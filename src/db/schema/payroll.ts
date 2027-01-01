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
import { organizations, workers } from "./core";

export const payroll = pgSchema("payroll");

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

export const payrollRuns = payroll.table(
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

export const payslips = payroll.table(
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
export const ledgerEntries = payroll.table(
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
export const agentApprovals = payroll.table(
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
