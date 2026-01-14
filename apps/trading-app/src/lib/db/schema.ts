import {
  pgTable,
  text,
  timestamp,
  jsonb,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Users table - stores OAuth account info
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  provider: text("provider").notNull(), // 'github' | 'vercel'
  externalId: text("external_id").notNull(),
  accessToken: text("access_token").notNull(), // encrypted
  refreshToken: text("refresh_token"), // encrypted
  username: text("username").notNull(),
  email: text("email"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  lastLoginAt: timestamp("last_login_at").defaultNow().notNull(),
});

// Linked accounts - for users who link multiple OAuth providers
export const accounts = pgTable("accounts", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  provider: text("provider").notNull(), // 'github' | 'vercel'
  externalId: text("external_id").notNull(),
  accessToken: text("access_token").notNull(), // encrypted
  refreshToken: text("refresh_token"), // encrypted
  username: text("username"),
  email: text("email"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// User API keys - encrypted storage for per-user keys
export const keys = pgTable("keys", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  keyType: text("key_type").notNull(), // 'anthropic' | 'openai' | 'github' | etc.
  encryptedKey: text("encrypted_key").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Tasks - trading tasks/commands
export const tasks = pgTable("tasks", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),

  // Task details
  title: text("title").notNull(),
  prompt: text("prompt").notNull(),
  agentType: text("agent_type").notNull(), // 'degen-savant' | 'flow-tracker' | etc.

  // Execution config
  repositoryUrl: text("repository_url"),
  branchName: text("branch_name"),
  maxDuration: integer("max_duration").default(60), // minutes
  keepAlive: boolean("keep_alive").default(false),

  // Status tracking
  status: text("status").notNull().default("pending"), // pending | running | completed | failed
  sandboxId: text("sandbox_id"),
  logs: text("logs"),
  result: jsonb("result"),
  error: text("error"),

  // Trading-specific fields
  tokenAddress: text("token_address"),
  tradePlan: jsonb("trade_plan"),
  riskScore: integer("risk_score"),
  verdict: text("verdict"), // 'APE' | 'WATCH' | 'AVOID'

  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  deletedAt: timestamp("deleted_at"), // soft delete
});

// Connectors - MCP server configurations
export const connectors = pgTable("connectors", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  name: text("name").notNull(),
  baseUrl: text("base_url").notNull(),
  env: text("env"), // encrypted JSON
  oauthClientId: text("oauth_client_id"),
  oauthClientSecret: text("oauth_client_secret"), // encrypted
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Trading agents configuration
export const agents = pgTable("agents", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  model: text("model").default("claude-sonnet-4-5-20250929"),
  tools: jsonb("tools"), // allowed tools
  systemPrompt: text("system_prompt"),
  category: text("category"), // 'analysis' | 'trading' | 'marketing'
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  tasks: many(tasks),
  accounts: many(accounts),
  keys: many(keys),
  connectors: many(connectors),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  user: one(users, {
    fields: [tasks.userId],
    references: [users.id],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const keysRelations = relations(keys, ({ one }) => ({
  user: one(users, {
    fields: [keys.userId],
    references: [users.id],
  }),
}));

export const connectorsRelations = relations(connectors, ({ one }) => ({
  user: one(users, {
    fields: [connectors.userId],
    references: [users.id],
  }),
}));

// Type exports
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type Account = typeof accounts.$inferSelect;
export type Key = typeof keys.$inferSelect;
export type Connector = typeof connectors.$inferSelect;
export type Agent = typeof agents.$inferSelect;
