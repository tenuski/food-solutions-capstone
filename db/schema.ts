import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
export const siteContent = sqliteTable("site_content", {
  id: text("id").primaryKey(), payload: text("payload").notNull(),
  revision: text("revision").notNull(), updatedAt: text("updated_at").notNull(),
});
export const requestReviews = sqliteTable("request_reviews", {
  requestId: text("request_id").primaryKey().references(() => requests.id),
  reviewer: text("reviewer").notNull(), outcome: text("outcome").notNull(), note: text("note").notNull(),
  revision: text("revision").notNull(), updatedAt: text("updated_at").notNull(),
});
export const requestEvents = sqliteTable("request_events", {
  id: text("id").primaryKey(), requestId: text("request_id").notNull().references(() => requests.id),
  kind: text("kind").notNull(), detail: text("detail").notNull(), createdAt: text("created_at").notNull(),
});
export const flavorCatalog = sqliteTable("flavor_catalog", {
  category: text("category").primaryKey(),
  names: text("names").notNull(),
  revision: text("revision").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const requests = sqliteTable("requests", {
  id: text("id").primaryKey(),
  payload: text("payload").notNull(),
  status: text("status").notNull().default("Nueva"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export const sessions = sqliteTable("admin_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  expiresAt: integer("expires_at").notNull(),
});
export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("reset_at").notNull(),
});
export const users = sqliteTable("users", {
  id: text("id").primaryKey(), username: text("username").notNull().unique(), name: text("name").notNull(),
  role: text("role").notNull(), salt: text("salt").notNull(), passwordHash: text("password_hash").notNull(),
  active: integer("active").notNull().default(1), createdAt: text("created_at").notNull(),
});
export const sessionUsers = sqliteTable("session_users", {
  tokenHash: text("token_hash").primaryKey(), userId: text("user_id").notNull().references(() => users.id),
});
export const compatRules = sqliteTable("compat_rules", {
  id: text("id").primaryKey(), application: text("application").notNull(), keyword: text("keyword").notNull(),
  phMin: real("ph_min"), phMax: real("ph_max"), verdict: text("verdict").notNull(),
  explanation: text("explanation").notNull(), validatedBy: text("validated_by").notNull().default(""),
  updatedAt: text("updated_at").notNull(),
});
export const deals = sqliteTable("deals", {
  requestId: text("request_id").primaryKey().references(() => requests.id), stage: text("stage").notNull(),
  product: text("product").notNull().default(""), quantityKg: real("quantity_kg").notNull().default(0),
  unitPriceCents: integer("unit_price_cents").notNull().default(0), totalCents: integer("total_cents").notNull().default(0),
  lostReason: text("lost_reason").notNull().default(""), quotedAt: text("quoted_at"), closedAt: text("closed_at"),
  revision: text("revision").notNull(), updatedAt: text("updated_at").notNull(),
});
