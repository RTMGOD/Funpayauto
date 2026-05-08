import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock DB and FunPay service
vi.mock("./db", () => ({
  getFunpayAccount: vi.fn().mockResolvedValue(null),
  upsertFunpayAccount: vi.fn().mockResolvedValue(undefined),
  getLibraryItems: vi.fn().mockResolvedValue([]),
  addLibraryItem: vi.fn().mockResolvedValue(1),
  updateLibraryItem: vi.fn().mockResolvedValue(undefined),
  deleteLibraryItem: vi.fn().mockResolvedValue(undefined),
  getRaiseSchedules: vi.fn().mockResolvedValue([]),
  upsertRaiseSchedule: vi.fn().mockResolvedValue(undefined),
  deleteRaiseSchedule: vi.fn().mockResolvedValue(undefined),
  updateRaiseScheduleLastRaised: vi.fn().mockResolvedValue(undefined),
  createPublishJob: vi.fn().mockResolvedValue(1),
  updatePublishJob: vi.fn().mockResolvedValue(undefined),
  getPublishJobs: vi.fn().mockResolvedValue([]),
  addActivityLog: vi.fn().mockResolvedValue(undefined),
  getActivityLog: vi.fn().mockResolvedValue([]),
  clearActivityLog: vi.fn().mockResolvedValue(undefined),
  getActiveLots: vi.fn().mockResolvedValue([]),
  upsertActiveLot: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("./funpay.service", () => ({
  getAccountInfo: vi.fn().mockResolvedValue({
    userId: "123",
    username: "TestUser",
    balance: "100 ₽",
    isOnline: true,
    activeLots: 5,
    activeOrders: 0,
    csrfToken: "test-csrf",
    phpsessid: "test-sessid",
  }),
  raiseLots: vi.fn().mockResolvedValue({ success: true, message: "Лоты подняты" }),
  getUserLots: vi.fn().mockResolvedValue([]),
  getChats: vi.fn().mockResolvedValue([]),
  getChatMessages: vi.fn().mockResolvedValue([]),
  sendChatMessage: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{ message: { content: '{"descriptions": ["Test desc 1", "Test desc 2"]}' } }],
  }),
}));

vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

function createMockContext(role: "user" | "admin" = "user"): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-user",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

// ─── Auth Tests ───────────────────────────────────────────────────────────────

describe("auth.me", () => {
  it("returns current user when authenticated", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).toBeDefined();
    expect(result?.id).toBe(1);
    expect(result?.name).toBe("Test User");
  });

  it("returns null when not authenticated", async () => {
    const ctx = { ...createMockContext(), user: null };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });
});

describe("auth.logout", () => {
  it("clears session cookie and returns success", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
  });
});

// ─── Account Tests ────────────────────────────────────────────────────────────

describe("account.get", () => {
  it("returns null when no account configured", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.account.get();
    expect(result).toBeNull();
  });
});

describe("account.saveKey", () => {
  it("saves golden key and returns account info", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.account.saveKey({ goldenKey: "test-golden-key-12345" });
    expect(result.success).toBe(true);
    expect(result.username).toBe("TestUser");
    expect(result.balance).toBe("100 ₽");
  });

  it("throws error for short golden key", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.account.saveKey({ goldenKey: "short" })).rejects.toThrow();
  });
});

// ─── Library Tests ────────────────────────────────────────────────────────────

describe("library.list", () => {
  it("returns library items", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.library.list();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("library.generateDescription", () => {
  it("generates descriptions for a library item", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.library.generateDescription({
      title: "ChatGPT промпты",
      category: "ChatGPT",
      count: 2,
    });
    expect(result.descriptions).toBeDefined();
    expect(Array.isArray(result.descriptions)).toBe(true);
  });
});

// ─── Activity Log Tests ───────────────────────────────────────────────────────

describe("activity.list", () => {
  it("returns activity log entries", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.activity.list({ limit: 10 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("activity.clear", () => {
  it("clears activity log", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.activity.clear();
    expect(result.success).toBe(true);
  });
});

// ─── Raiser Tests ─────────────────────────────────────────────────────────────

describe("raiser.schedules", () => {
  it("returns raise schedules", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.raiser.schedules();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("raiser.upsertSchedule", () => {
  it("creates a raise schedule", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.raiser.upsertSchedule({
      categoryId: "4085",
      categoryName: "ChatGPT",
      intervalMinutes: 60,
      isEnabled: true,
    });
    expect(result.success).toBe(true);
  });
});

// ─── Categories Tests ─────────────────────────────────────────────────────────

describe("categories.list", () => {
  it("returns list of FunPay categories", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.categories.list();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0]).toHaveProperty("id");
    expect(result[0]).toHaveProperty("name");
  });

  it("includes ChatGPT category", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.categories.list();
    const chatgpt = result.find((c) => c.name.includes("ChatGPT"));
    expect(chatgpt).toBeDefined();
  });
});

// ─── Publish Tests ────────────────────────────────────────────────────────────

describe("publish.previewPrices", () => {
  it("generates random prices within range", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.publish.previewPrices({
      minPrice: 1.0,
      maxPrice: 5.0,
      count: 10,
    });
    expect(result.prices).toHaveLength(10);
    for (const price of result.prices) {
      expect(price).toBeGreaterThanOrEqual(1.0);
      expect(price).toBeLessThanOrEqual(5.0);
    }
  });
});

describe("publish.jobs", () => {
  it("returns publish jobs list", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.publish.jobs();
    expect(Array.isArray(result)).toBe(true);
  });
});
