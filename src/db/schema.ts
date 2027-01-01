import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  pgEnum,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

export const workerTypeEnum = pgEnum("worker_type", ["agent", "human"]);
export const workerStatusEnum = pgEnum("worker_status", [
  "active",
  "paused",
  "needs_review",
]);
export const autonomyLevelEnum = pgEnum("autonomy_level", [
  "supervised",
  "semi_autonomous",
  "autonomous",
]);
export const payrollRunStatusEnum = pgEnum("payroll_run_status", [
  "draft",
  "awaiting_approval",
  "approved",
  "processing",
  "paid",
  "failed",
]);
export const approvalStatusEnum = pgEnum("approval_status", [
  "pending",
  "approved",
  "rejected",
]);
export const ledgerEntryTypeEnum = pgEnum("ledger_entry_type", [
  "debit",
  "credit",
]);
export const riskLevelEnum = pgEnum("risk_level", ["low", "medium", "high"]);

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  defaultCurrency: text("default_currency").notNull().default("USD"),
  taxJurisdiction: text("tax_jurisdiction").notNull().default("US"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const workers = pgTable(
  "workers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").unique(),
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

export const payrollRuns = pgTable(
  "payroll_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    periodLabel: text("period_label").notNull(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    payDate: timestamp("pay_date", { withTimezone: true }).notNull(),
    status: payrollRunStatusEnum("status").notNull().default("draft"),
    grossTotalCents: integer("gross_total_cents").notNull().default(0),
    taxTotalCents: integer("tax_total_cents").notNull().default(0),
    netTotalCents: integer("net_total_cents").notNull().default(0),
    preparedByAgentId: uuid("prepared_by_agent_id").references(() => workers.id),
    approvedByUserId: uuid("approved_by_user_id").references(() => workers.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("payroll_runs_org_idx").on(table.organizationId)]
);

export const payslips = pgTable(
  "payslips",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    payrollRunId: uuid("payroll_run_id")
      .notNull()
      .references(() => payrollRuns.id, { onDelete: "cascade" }),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "restrict" }),
    grossCents: integer("gross_cents").notNull(),
    taxWithheldCents: integer("tax_withheld_cents").notNull().default(0),
    deductionsCents: integer("deductions_cents").notNull().default(0),
    netCents: integer("net_cents").notNull(),
    breakdown: jsonb("breakdown").$type<Record<string, number>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("payslips_run_idx").on(table.payrollRunId)]
);

/**
 * Immutable double-entry ledger: every payroll payout must balance
 * (sum of debit cents === sum of credit cents).
 */
export const ledgerEntries = pgTable(
  "ledger_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    payrollRunId: uuid("payroll_run_id").references(() => payrollRuns.id, {
      onDelete: "restrict",
    }),
    accountCode: text("account_code").notNull(),
    accountName: text("account_name").notNull(),
    entryType: ledgerEntryTypeEnum("entry_type").notNull(),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    memo: text("memo").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("ledger_run_idx").on(table.payrollRunId)]
);

/**
 * Human-in-the-loop approval gate before any agent moves money
 * or modifies finalized payroll records.
 */
export const agentApprovals = pgTable(
  "agent_approvals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    agentId: uuid("agent_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    payrollRunId: uuid("payroll_run_id").references(() => payrollRuns.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    summary: text("summary").notNull(),
    amountCents: integer("amount_cents").notNull().default(0),
    riskLevel: riskLevelEnum("risk_level").notNull().default("medium"),
    status: approvalStatusEnum("status").notNull().default("pending"),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => workers.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("approvals_status_idx").on(table.status)]
);

export const auditLogs = pgTable(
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
