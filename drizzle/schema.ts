import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  boolean,
  float,
  json,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// FunPay account settings per user
export const funpayAccounts = mysqlTable("funpay_accounts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  goldenKey: text("goldenKey").notNull(),
  username: varchar("username", { length: 128 }),
  funpayUserId: varchar("funpayUserId", { length: 64 }),
  balance: varchar("balance", { length: 64 }),
  isOnline: boolean("isOnline").default(false),
  lastChecked: timestamp("lastChecked"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FunpayAccount = typeof funpayAccounts.$inferSelect;

// Digital goods library
export const lotsLibrary = mysqlTable("lots_library", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"), // null = system/built-in
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 128 }).notNull(),
  subcategory: varchar("subcategory", { length: 128 }),
  tags: text("tags"), // comma-separated
  defaultMinPrice: float("defaultMinPrice").default(0.5),
  defaultMaxPrice: float("defaultMaxPrice").default(5.0),
  isBuiltIn: boolean("isBuiltIn").default(false),
  isActive: boolean("isActive").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LotLibraryItem = typeof lotsLibrary.$inferSelect;

// Raise schedules
export const raiseSchedules = mysqlTable("raise_schedules", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  categoryId: varchar("categoryId", { length: 64 }).notNull(),
  categoryName: varchar("categoryName", { length: 128 }),
  intervalMinutes: int("intervalMinutes").default(60).notNull(),
  isEnabled: boolean("isEnabled").default(true),
  lastRaisedAt: timestamp("lastRaisedAt"),
  nextRaiseAt: timestamp("nextRaiseAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RaiseSchedule = typeof raiseSchedules.$inferSelect;

// Publish jobs (bulk publication history)
export const publishJobs = mysqlTable("publish_jobs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  status: mysqlEnum("status", ["pending", "running", "completed", "failed"]).default("pending"),
  totalLots: int("totalLots").default(0),
  publishedLots: int("publishedLots").default(0),
  failedLots: int("failedLots").default(0),
  categoryId: varchar("categoryId", { length: 64 }),
  categoryName: varchar("categoryName", { length: 128 }),
  minPrice: float("minPrice"),
  maxPrice: float("maxPrice"),
  delaySeconds: int("delaySeconds").default(5),
  config: json("config"), // full job config
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PublishJob = typeof publishJobs.$inferSelect;

// Activity log
export const activityLog = mysqlTable("activity_log", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: mysqlEnum("type", ["raise", "publish", "error", "auth", "lot_edit", "chat", "system"]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message"),
  metadata: json("metadata"),
  isError: boolean("isError").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ActivityLogEntry = typeof activityLog.$inferSelect;

// Active FunPay lots cache
export const activeLots = mysqlTable("active_lots", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  funpayLotId: varchar("funpayLotId", { length: 64 }).notNull(),
  title: varchar("title", { length: 255 }),
  price: float("price"),
  categoryId: varchar("categoryId", { length: 64 }),
  categoryName: varchar("categoryName", { length: 128 }),
  isActive: boolean("isActive").default(true),
  lastSynced: timestamp("lastSynced").defaultNow(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ActiveLot = typeof activeLots.$inferSelect;
