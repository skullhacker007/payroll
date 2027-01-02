import {
  pgEnum,
  pgSchema,
  uuid,
  text,
  integer,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

export const core = pgSchema("core");

export const workerTypeEnum = pgEnum("worker_type", ["agent", "human"]);
export const workerStatusEnum = pgEnum("worker_status", [
  "active",
  "paused",
  "needs_review",
  "deactive",
]);
export const autonomyLevelEnum = pgEnum("autonomy_level", [
  "supervised",
  "semi_autonomous",
  "autonomous",
]);

export const organizations = core.table("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  defaultCurrency: text("default_currency").notNull().default("USD"),
  taxJurisdiction: text("tax_jurisdiction").notNull().default("US"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const workers = core.table(
  "workers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    /** null = Direct (our own internal employee), otherwise assigned client ID */
    clientId: uuid("client_id"),
    name: text("name").notNull(),
    email: text("email").unique(),
    phone: text("phone"),
    role: text("role").notNull(),
    department: text("department").notNull(),
    type: workerTypeEnum("type").notNull().default("agent"),
    status: workerStatusEnum("status").notNull().default("active"),
    autonomyLevel: autonomyLevelEnum("autonomy_level")
      .notNull()
      .default("supervised"),
    /** Base pay or monthly budget allocation in minor units (cents) */
    compensationCents: integer("compensation_cents").notNull().default(0),
    /** Model identifier for AI agent employees */
    agentModel: text("agent_model"),
    systemPromptRef: text("system_prompt_ref"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("workers_org_idx").on(table.organizationId)]
);

/* Authentication accounts (replaces the in-memory user store) */
export const appUsers = core.table(
  "app_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    company: text("company"),
    role: text("role").notNull(),
    department: text("department").notNull(),
    title: text("title").notNull(),
    passwordHash: text("password_hash").notNull(),
    /** Linked payroll/HR record, when the account belongs to a worker. */
    workerId: uuid("worker_id").references(() => workers.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("app_users_org_idx").on(table.organizationId)]
);

export const auditLogs = core.table(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    actorId: uuid("actor_id").references(() => workers.id),
    actorName: text("actor_name").notNull(),
    actorType: text("actor_type").notNull(),
    action: text("action").notNull(),
    resource: text("resource").notNull(),
    outcome: text("outcome").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("audit_org_idx").on(table.organizationId)]
);
