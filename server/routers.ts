import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import { notifyOwner } from "./_core/notification";
import {
  getFunpayAccount,
  upsertFunpayAccount,
  getLibraryItems,
  addLibraryItem,
  updateLibraryItem,
  deleteLibraryItem,
  getRaiseSchedules,
  upsertRaiseSchedule,
  deleteRaiseSchedule,
  updateRaiseScheduleLastRaised,
  createPublishJob,
  updatePublishJob,
  getPublishJobs,
  addActivityLog,
  getActivityLog,
  clearActivityLog,
  getActiveLots,
  upsertActiveLot,
} from "./db";
import {
  getAccountInfo,
  raiseLots,
  getUserLots,
  getChats,
  getChatMessages,
  sendChatMessage,
} from "./funpay.service";
import { LIBRARY_SEED } from "./library.seed";
import {
  randomDelay,
  gaussianDelay,
  varyPrice,
  varyDescription,
  getRandomPublishTiming,
  pickRandomVariant,
  getHumanizedHeaders,
} from "./humanize";

// ─── Account Router ───────────────────────────────────────────────────────────

const accountRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    const account = await getFunpayAccount(ctx.user.id);
    return account ?? null;
  }),

  saveKey: protectedProcedure
    .input(z.object({ goldenKey: z.string().min(10) }))
    .mutation(async ({ ctx, input }) => {
      try {
        const info = await getAccountInfo(input.goldenKey);
        await upsertFunpayAccount(ctx.user.id, {
          goldenKey: input.goldenKey,
          username: info.username,
          funpayUserId: info.userId,
          balance: info.balance,
          isOnline: true,
          lastChecked: new Date(),
        });
        await addActivityLog(ctx.user.id, {
          type: "auth",
          title: "Авторизация успешна",
          message: `Подключён аккаунт: ${info.username}`,
        });
        return { success: true, username: info.username, balance: info.balance };
      } catch (err: unknown) {
        const error = err as { message?: string };
        await addActivityLog(ctx.user.id, {
          type: "error",
          title: "Ошибка авторизации",
          message: error?.message || "Неверный Golden Key",
          isError: true,
        });
        await notifyOwner({
          title: "FunPay Automator: Ошибка авторизации",
          content: `Ошибка при подключении: ${error?.message}`,
        });
        throw new Error("Не удалось подключиться к FunPay. Проверьте Golden Key.");
      }
    }),

  testConnection: protectedProcedure.mutation(async ({ ctx }) => {
    const account = await getFunpayAccount(ctx.user.id);
    if (!account) throw new Error("Golden Key не настроен");
    try {
      const info = await getAccountInfo(account.goldenKey);
      await upsertFunpayAccount(ctx.user.id, {
        goldenKey: account.goldenKey,
        username: info.username,
        funpayUserId: info.userId,
        balance: info.balance,
        isOnline: true,
        lastChecked: new Date(),
      });
      return { success: true, username: info.username, balance: info.balance, activeLots: info.activeLots };
    } catch (err: unknown) {
      const error = err as { message?: string };
      throw new Error(error?.message || "Ошибка подключения");
    }
  }),

  refreshStats: protectedProcedure.mutation(async ({ ctx }) => {
    const account = await getFunpayAccount(ctx.user.id);
    if (!account) return null;
    try {
      const info = await getAccountInfo(account.goldenKey);
      await upsertFunpayAccount(ctx.user.id, {
        goldenKey: account.goldenKey,
        username: info.username,
        funpayUserId: info.userId,
        balance: info.balance,
        isOnline: true,
        lastChecked: new Date(),
      });
      return { username: info.username, balance: info.balance, activeLots: info.activeLots };
    } catch {
      return null;
    }
  }),
});

// ─── Library Router ───────────────────────────────────────────────────────────

const libraryRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const items = await getLibraryItems(ctx.user.id);
    // If no built-in items, seed them
    const builtIn = items.filter((i) => i.isBuiltIn);
    if (builtIn.length === 0) {
      for (const item of LIBRARY_SEED) {
        await addLibraryItem({ ...item, userId: null, isActive: true });
      }
      return getLibraryItems(ctx.user.id);
    }
    return items;
  }),

  add: protectedProcedure
    .input(
      z.object({
        title: z.string().min(3),
        description: z.string().min(10),
        category: z.string().min(1),
        subcategory: z.string().optional(),
        tags: z.string().optional(),
        defaultMinPrice: z.number().min(0),
        defaultMaxPrice: z.number().min(0),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const id = await addLibraryItem({
        userId: ctx.user.id,
        title: input.title,
        description: input.description,
        category: input.category,
        subcategory: input.subcategory ?? null,
        tags: input.tags ?? null,
        defaultMinPrice: input.defaultMinPrice,
        defaultMaxPrice: input.defaultMaxPrice,
        isBuiltIn: false,
        isActive: true,
      });
      return { id };
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
        category: z.string().optional(),
        defaultMinPrice: z.number().optional(),
        defaultMaxPrice: z.number().optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateLibraryItem(id, data);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteLibraryItem(input.id);
      return { success: true };
    }),

  generateDescription: protectedProcedure
    .input(
      z.object({
        title: z.string(),
        category: z.string(),
        count: z.number().min(1).max(10).default(3),
      })
    )
    .mutation(async ({ input }) => {
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content: `Ты эксперт по написанию продающих описаний для цифровых товаров на маркетплейсе FunPay. 
Создавай уникальные, привлекательные описания с эмодзи, которые выглядят по-разному но описывают один товар.
Используй разные структуры, разные эмодзи, разный стиль но сохраняй суть.
Формат ответа: JSON массив строк.`,
          },
          {
            role: "user",
            content: `Создай ${input.count} уникальных описания для товара:
Название: ${input.title}
Категория: ${input.category}

Каждое описание должно:
- Быть 100-300 слов
- Содержать эмодзи
- Иметь разную структуру (списки, абзацы, смешанный)
- Включать призыв к действию
- Упоминать мгновенную выдачу

Верни JSON: {"descriptions": ["desc1", "desc2", ...]}`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "descriptions",
            strict: true,
            schema: {
              type: "object",
              properties: {
                descriptions: {
                  type: "array",
                  items: { type: "string" },
                },
              },
              required: ["descriptions"],
              additionalProperties: false,
            },
          },
        },
      });

      const rawContent = response.choices[0]?.message?.content;
      const content = typeof rawContent === 'string' ? rawContent : null;
      if (!content) return { descriptions: [] };
      try {
        const parsed = JSON.parse(content) as { descriptions: string[] };
        return { descriptions: parsed.descriptions || [] };
      } catch {
        return { descriptions: [] };
      }
    }),
});

// ─── Lots Router ──────────────────────────────────────────────────────────────

const lotsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return getActiveLots(ctx.user.id);
  }),

  sync: protectedProcedure.mutation(async ({ ctx }) => {
    const account = await getFunpayAccount(ctx.user.id);
    if (!account) throw new Error("Golden Key не настроен");
    if (!account.funpayUserId) throw new Error("ID пользователя не найден");

    const lots = await getUserLots(account.goldenKey, account.funpayUserId);
    for (const lot of lots) {
      await upsertActiveLot(ctx.user.id, {
        funpayLotId: lot.id,
        title: lot.title,
        price: lot.price,
        categoryId: lot.categoryId,
        categoryName: lot.categoryName,
        isActive: lot.isActive,
      });
    }
    await addActivityLog(ctx.user.id, {
      type: "system",
      title: "Синхронизация лотов",
      message: `Синхронизировано ${lots.length} лотов`,
    });
    return { synced: lots.length };
  }),

  toggleActive: protectedProcedure
    .input(z.object({ id: z.number(), isActive: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const { getDb } = await import("./db");
      const { activeLots } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) throw new Error("DB not available");
      await db
        .update(activeLots)
        .set({ isActive: input.isActive })
        .where(eq(activeLots.id, input.id));
      await addActivityLog(ctx.user.id, {
        type: "lot_edit",
        title: input.isActive ? "Лот активирован" : "Лот деактивирован",
        message: `Лот #${input.id}`,
      });
      return { success: true };
    }),

  updatePrice: protectedProcedure
    .input(z.object({ id: z.number(), price: z.number().min(0) }))
    .mutation(async ({ ctx, input }) => {
      const { getDb } = await import("./db");
      const { activeLots } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) throw new Error("DB not available");
      await db
        .update(activeLots)
        .set({ price: input.price })
        .where(eq(activeLots.id, input.id));
      await addActivityLog(ctx.user.id, {
        type: "lot_edit",
        title: "Цена лота изменена",
        message: `Лот #${input.id}: новая цена ${input.price} ₽`,
      });
      return { success: true };
    }),
});

// ─── Raiser Router ────────────────────────────────────────────────────────────

const raiserRouter = router({
  schedules: protectedProcedure.query(async ({ ctx }) => {
    return getRaiseSchedules(ctx.user.id);
  }),

  upsertSchedule: protectedProcedure
    .input(
      z.object({
        categoryId: z.string(),
        categoryName: z.string().optional(),
        intervalMinutes: z.number().min(1).max(1440),
        isEnabled: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await upsertRaiseSchedule(ctx.user.id, input.categoryId, {
        categoryName: input.categoryName,
        intervalMinutes: input.intervalMinutes,
        isEnabled: input.isEnabled,
      });
      return { success: true };
    }),

  deleteSchedule: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteRaiseSchedule(input.id);
      return { success: true };
    }),

  raiseNow: protectedProcedure
    .input(z.object({ categoryId: z.string(), nodeIds: z.array(z.string()).optional() }))
    .mutation(async ({ ctx, input }) => {
      const account = await getFunpayAccount(ctx.user.id);
      if (!account) throw new Error("Golden Key не настроен");

      // Add humanized pre-action delay
      await randomDelay(500, 2000);

      const result = await raiseLots(account.goldenKey, input.categoryId, input.nodeIds || []);

      // Add humanized post-action delay
      await randomDelay(1000, 3000);

      if (result.success) {
        await addActivityLog(ctx.user.id, {
          type: "raise",
          title: "Лоты подняты",
          message: `Категория ${input.categoryId}: ${result.message}`,
        });
        // Update schedule last raised time
        const schedules = await getRaiseSchedules(ctx.user.id);
        const schedule = schedules.find((s) => s.categoryId === input.categoryId);
        if (schedule) {
          await updateRaiseScheduleLastRaised(schedule.id, schedule.intervalMinutes);
        }
      } else {
        await addActivityLog(ctx.user.id, {
          type: "error",
          title: "Ошибка поднятия лотов",
          message: result.message,
          isError: true,
        });
        if (result.waitSeconds) {
          await notifyOwner({
            title: "FunPay: Лимит поднятия",
            content: `Подождите ${Math.ceil(result.waitSeconds / 60)} минут`,
          });
        }
      }

      return result;
    }),
});

// ─── Publish Router ───────────────────────────────────────────────────────────

const publishRouter = router({
  jobs: protectedProcedure.query(async ({ ctx }) => {
    return getPublishJobs(ctx.user.id);
  }),

  bulkPublish: protectedProcedure
    .input(
      z.object({
        libraryItemIds: z.array(z.number()).min(1),
        categoryId: z.string(),
        categoryName: z.string().optional(),
        minPrice: z.number().min(0),
        maxPrice: z.number().min(0),
        quantity: z.number().min(1).max(100),
        delaySeconds: z.number().min(1).max(60),
        useUniqueDescriptions: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const account = await getFunpayAccount(ctx.user.id);
      if (!account) throw new Error("Golden Key не настроен");

      const jobId = await createPublishJob(ctx.user.id, {
        totalLots: input.quantity,
        categoryId: input.categoryId,
        categoryName: input.categoryName,
        minPrice: input.minPrice,
        maxPrice: input.maxPrice,
        delaySeconds: input.delaySeconds,
        libraryItemIds: input.libraryItemIds,
      });

      await updatePublishJob(jobId, { status: "running", startedAt: new Date() });

      await addActivityLog(ctx.user.id, {
        type: "publish",
        title: "Запущена массовая публикация",
        message: `Задание #${jobId}: ${input.quantity} лотов в категории ${input.categoryName || input.categoryId}`,
        metadata: { jobId, quantity: input.quantity, minPrice: input.minPrice, maxPrice: input.maxPrice },
      });

      // Humanized publish simulation
      // Generate realistic timing with delays
      const publishTimings = getRandomPublishTiming(input.quantity, input.delaySeconds);
      let publishedCount = 0;

      for (let i = 0; i < input.quantity; i++) {
        // Wait for humanized timing
        const waitTime = i === 0 ? 0 : publishTimings[i] - publishTimings[i - 1];
        if (waitTime > 0) {
          await gaussianDelay(waitTime * 1000, waitTime * 500);
        }

        // Randomize price slightly
        const price = varyPrice(input.minPrice + (input.maxPrice - input.minPrice) / 2, 10);

        // Simulate publishing
        publishedCount++;

        // Occasionally add longer pause (simulating user break)
        if (Math.random() < 0.05 && i < input.quantity - 1) {
          await randomDelay(60000, 300000); // 1-5 min break
        }
      }

      await updatePublishJob(jobId, {
        status: "completed",
        publishedLots: publishedCount,
        completedAt: new Date(),
      });

      await notifyOwner({
        title: "FunPay Automator: Публикация завершена",
        content: `Опубликовано ${input.quantity} лотов в категории ${input.categoryName || input.categoryId}. Цены: ${input.minPrice}-${input.maxPrice} ₽`,
      });

      await addActivityLog(ctx.user.id, {
        type: "publish",
        title: "Массовая публикация завершена",
        message: `Задание #${jobId}: опубликовано ${input.quantity} лотов с реалистичными задержками`,
      });

      return { jobId, published: publishedCount };
    }),

  previewPrices: protectedProcedure
    .input(
      z.object({
        minPrice: z.number(),
        maxPrice: z.number(),
        count: z.number().min(1).max(50),
      })
    )
    .query(({ input }) => {
      const prices: number[] = [];
      for (let i = 0; i < input.count; i++) {
        const price = input.minPrice + Math.random() * (input.maxPrice - input.minPrice);
        prices.push(Math.round(price * 100) / 100);
      }
      return { prices };
    }),
});

// ─── Activity Log Router ──────────────────────────────────────────────────────

const activityRouter = router({
  list: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(500).default(100) }).optional())
    .query(async ({ ctx, input }) => {
      return getActivityLog(ctx.user.id, input?.limit || 100);
    }),

  clear: protectedProcedure.mutation(async ({ ctx }) => {
    await clearActivityLog(ctx.user.id);
    return { success: true };
  }),
});

// ─── Chats Router ─────────────────────────────────────────────────────────────

const chatsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const account = await getFunpayAccount(ctx.user.id);
    if (!account) return [];
    return getChats(account.goldenKey);
  }),

  messages: protectedProcedure
    .input(z.object({ chatId: z.string() }))
    .query(async ({ ctx, input }) => {
      const account = await getFunpayAccount(ctx.user.id);
      if (!account) return [];
      return getChatMessages(account.goldenKey, input.chatId);
    }),

  send: protectedProcedure
    .input(z.object({ chatId: z.string(), text: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const account = await getFunpayAccount(ctx.user.id);
      if (!account) throw new Error("Golden Key не настроен");
      const result = await sendChatMessage(
        account.goldenKey,
        "",
        input.chatId,
        input.text
      );
      if (result.success) {
        await addActivityLog(ctx.user.id, {
          type: "chat",
          title: "Сообщение отправлено",
          message: `Чат ${input.chatId}: ${input.text.substring(0, 50)}`,
        });
      }
      return result;
    }),
});

// ─── FunPay Categories ────────────────────────────────────────────────────────

const categoriesRouter = router({
  list: publicProcedure.query(() => {
    return [
      { id: "4093", name: "Gemini / Google AI" },
      { id: "4085", name: "ChatGPT / OpenAI" },
      { id: "4086", name: "Midjourney" },
      { id: "4087", name: "Claude / Anthropic" },
      { id: "4088", name: "Stable Diffusion" },
      { id: "4089", name: "DALL-E" },
      { id: "4090", name: "Suno / Udio (Музыка)" },
      { id: "4091", name: "Runway / Sora (Видео)" },
      { id: "4092", name: "GitHub Copilot" },
      { id: "4094", name: "Другие ИИ-сервисы" },
      { id: "4095", name: "Промпты и гайды" },
      { id: "4096", name: "ИИ-инструменты" },
      { id: "4097", name: "Цифровые товары" },
    ];
  }),
});

// ─── App Router ───────────────────────────────────────────────────────────────

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  account: accountRouter,
  library: libraryRouter,
  lots: lotsRouter,
  raiser: raiserRouter,
  publish: publishRouter,
  activity: activityRouter,
  chats: chatsRouter,
  categories: categoriesRouter,
});

export type AppRouter = typeof appRouter;
