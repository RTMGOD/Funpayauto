import { eq, desc, and, isNull, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  funpayAccounts,
  lotsLibrary,
  raiseSchedules,
  publishJobs,
  activityLog,
  activeLots,
  type FunpayAccount,
  type LotLibraryItem,
  type RaiseSchedule,
  type PublishJob,
  type ActivityLogEntry,
  type ActiveLot,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ───────────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    const value = user[field];
    if (value !== undefined) {
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    }
  }

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }

  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }

  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── FunPay Accounts ─────────────────────────────────────────────────────────

export async function getFunpayAccount(userId: number): Promise<FunpayAccount | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(funpayAccounts)
    .where(eq(funpayAccounts.userId, userId))
    .limit(1);
  return result[0];
}

export async function upsertFunpayAccount(
  userId: number,
  data: {
    goldenKey: string;
    username?: string;
    funpayUserId?: string;
    balance?: string;
    isOnline?: boolean;
    lastChecked?: Date;
  }
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const existing = await getFunpayAccount(userId);
  if (existing) {
    await db
      .update(funpayAccounts)
      .set({
        goldenKey: data.goldenKey,
        username: data.username ?? existing.username,
        funpayUserId: data.funpayUserId ?? existing.funpayUserId,
        balance: data.balance ?? existing.balance,
        isOnline: data.isOnline ?? existing.isOnline,
        lastChecked: data.lastChecked ?? new Date(),
      })
      .where(eq(funpayAccounts.userId, userId));
  } else {
    await db.insert(funpayAccounts).values({
      userId,
      goldenKey: data.goldenKey,
      username: data.username,
      funpayUserId: data.funpayUserId,
      balance: data.balance,
      isOnline: data.isOnline ?? false,
      lastChecked: data.lastChecked ?? new Date(),
    });
  }
}

// ─── Library ─────────────────────────────────────────────────────────────────

export async function getLibraryItems(userId?: number): Promise<LotLibraryItem[]> {
  const db = await getDb();
  if (!db) return [];
  const result = await db
    .select()
    .from(lotsLibrary)
    .where(
      or(
        eq(lotsLibrary.isBuiltIn, true),
        userId ? eq(lotsLibrary.userId, userId) : isNull(lotsLibrary.userId)
      )
    )
    .orderBy(desc(lotsLibrary.isBuiltIn), desc(lotsLibrary.createdAt));
  return result;
}

export async function addLibraryItem(
  item: Omit<LotLibraryItem, "id" | "createdAt" | "updatedAt">
): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.insert(lotsLibrary).values(item);
  return (result[0] as { insertId?: number })?.insertId ?? 0;
}

export async function updateLibraryItem(
  id: number,
  data: Partial<LotLibraryItem>
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(lotsLibrary).set(data).where(eq(lotsLibrary.id, id));
}

export async function deleteLibraryItem(id: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(lotsLibrary).where(eq(lotsLibrary.id, id));
}

// ─── Raise Schedules ─────────────────────────────────────────────────────────

export async function getRaiseSchedules(userId: number): Promise<RaiseSchedule[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(raiseSchedules).where(eq(raiseSchedules.userId, userId));
}

export async function upsertRaiseSchedule(
  userId: number,
  categoryId: string,
  data: { categoryName?: string; intervalMinutes: number; isEnabled: boolean }
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const existing = await db
    .select()
    .from(raiseSchedules)
    .where(and(eq(raiseSchedules.userId, userId), eq(raiseSchedules.categoryId, categoryId)))
    .limit(1);

  const nextRaiseAt = new Date(Date.now() + data.intervalMinutes * 60 * 1000);

  if (existing.length > 0) {
    await db
      .update(raiseSchedules)
      .set({ ...data, nextRaiseAt })
      .where(and(eq(raiseSchedules.userId, userId), eq(raiseSchedules.categoryId, categoryId)));
  } else {
    await db.insert(raiseSchedules).values({
      userId,
      categoryId,
      categoryName: data.categoryName,
      intervalMinutes: data.intervalMinutes,
      isEnabled: data.isEnabled,
      nextRaiseAt,
    });
  }
}

export async function updateRaiseScheduleLastRaised(id: number, intervalMinutes: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const now = new Date();
  const nextRaiseAt = new Date(now.getTime() + intervalMinutes * 60 * 1000);
  await db
    .update(raiseSchedules)
    .set({ lastRaisedAt: now, nextRaiseAt })
    .where(eq(raiseSchedules.id, id));
}

export async function deleteRaiseSchedule(id: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(raiseSchedules).where(eq(raiseSchedules.id, id));
}

// ─── Publish Jobs ─────────────────────────────────────────────────────────────

export async function createPublishJob(
  userId: number,
  config: Record<string, unknown>
): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.insert(publishJobs).values({
    userId,
    status: "pending",
    totalLots: (config.totalLots as number) || 0,
    categoryId: config.categoryId as string,
    categoryName: config.categoryName as string,
    minPrice: config.minPrice as number,
    maxPrice: config.maxPrice as number,
    delaySeconds: (config.delaySeconds as number) || 5,
    config,
  });
  return (result[0] as { insertId?: number })?.insertId ?? 0;
}

export async function updatePublishJob(
  id: number,
  data: Partial<PublishJob>
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(publishJobs).set(data).where(eq(publishJobs.id, id));
}

export async function getPublishJobs(userId: number): Promise<PublishJob[]> {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(publishJobs)
    .where(eq(publishJobs.userId, userId))
    .orderBy(desc(publishJobs.createdAt))
    .limit(50);
}

// ─── Activity Log ─────────────────────────────────────────────────────────────

export async function addActivityLog(
  userId: number,
  entry: {
    type: ActivityLogEntry["type"];
    title: string;
    message?: string;
    metadata?: unknown;
    isError?: boolean;
  }
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.insert(activityLog).values({
    userId,
    type: entry.type,
    title: entry.title,
    message: entry.message,
    metadata: entry.metadata as Record<string, unknown>,
    isError: entry.isError ?? false,
  });
}

export async function getActivityLog(userId: number, limit = 100): Promise<ActivityLogEntry[]> {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(activityLog)
    .where(eq(activityLog.userId, userId))
    .orderBy(desc(activityLog.createdAt))
    .limit(limit);
}

export async function clearActivityLog(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(activityLog).where(eq(activityLog.userId, userId));
}

// ─── Active Lots ─────────────────────────────────────────────────────────────

export async function getActiveLots(userId: number): Promise<ActiveLot[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(activeLots).where(eq(activeLots.userId, userId));
}

export async function upsertActiveLot(
  userId: number,
  lot: { funpayLotId: string; title?: string; price?: number; categoryId?: string; categoryName?: string; isActive?: boolean }
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const existing = await db
    .select()
    .from(activeLots)
    .where(and(eq(activeLots.userId, userId), eq(activeLots.funpayLotId, lot.funpayLotId)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(activeLots)
      .set({ ...lot, lastSynced: new Date() })
      .where(and(eq(activeLots.userId, userId), eq(activeLots.funpayLotId, lot.funpayLotId)));
  } else {
    await db.insert(activeLots).values({ userId, ...lot, lastSynced: new Date() });
  }
}
