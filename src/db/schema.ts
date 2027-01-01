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

export const requisitionPriorityEnum = pgEnum("requisition_priority", [
  "low",
  "medium",
  "high",
]);
export const requisitionStatusEnum = pgEnum("requisition_status", [
  "open",
  "closing_soon",
  "filled",
]);
export const candidateStageEnum = pgEnum("candidate_stage", [
  "applied",
  "screening",
  "interview",
  "offer",
  "hired",
]);
export const candidateSourceEnum = pgEnum("candidate_source", [
  "Referral",
  "LinkedIn",
  "Direct",
  "Agency",
]);
export const clientSlaHealthEnum = pgEnum("client_sla_health", [
  "healthy",
  "watch",
  "at_risk",
]);
export const clientStatusEnum = pgEnum("client_status", [
  "active",
  "onboarding",
  "paused",
]);
export const leaveTypeEnum = pgEnum("leave_type", [
  "Earned Leave",
  "Sick Leave",
  "Casual Leave",
]);
export const leaveStatusEnum = pgEnum("leave_status", [
  "pending",
  "approved",
  "declined",
]);
export const statutoryStatusEnum = pgEnum("statutory_status", [
  "ready",
  "due_soon",
  "filed",
]);

export const jobRequisitions = pgTable(
  "job_requisitions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    department: text("department").notNull(),
    location: text("location").notNull(),
    employmentType: text("employment_type").notNull().default("Full-Time"),
    priority: requisitionPriorityEnum("priority").notNull().default("medium"),
    openings: integer("openings").notNull().default(1),
    applicants: integer("applicants").notNull().default(0),
    hiringManager: text("hiring_manager").notNull(),
    status: requisitionStatusEnum("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("job_requisitions_org_idx").on(table.organizationId)]
);

export const candidates = pgTable(
  "candidates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    requisitionId: uuid("requisition_id").references(() => jobRequisitions.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    roleTitle: text("role_title").notNull(),
    department: text("department").notNull(),
    experienceYears: integer("experience_years").notNull().default(0),
    expectedCtcAnnualCents: integer("expected_ctc_annual_cents")
      .notNull()
      .default(0),
    stage: candidateStageEnum("stage").notNull().default("applied"),
    source: candidateSourceEnum("source").notNull().default("Direct"),
    appliedAt: timestamp("applied_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("candidates_org_idx").on(table.organizationId),
    index("candidates_stage_idx").on(table.stage),
  ]
);

export const clients = pgTable(
  "clients",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    industry: text("industry").notNull(),
    contactName: text("contact_name").notNull(),
    contactEmail: text("contact_email").notNull(),
    contactPhone: text("contact_phone"),
    employeeCount: integer("employee_count").notNull().default(0),
    monthlyRetainerCents: integer("monthly_retainer_cents")
      .notNull()
      .default(0),
    nextCycleDate: timestamp("next_cycle_date", { withTimezone: true }).notNull(),
    slaHealth: clientSlaHealthEnum("sla_health").notNull().default("healthy"),
    status: clientStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("clients_org_idx").on(table.organizationId)]
);

export const leaveRequests = pgTable(
  "leave_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    workerId: uuid("worker_id").references(() => workers.id, {
      onDelete: "set null",
    }),
    workerName: text("worker_name").notNull(),
    department: text("department").notNull(),
    leaveType: leaveTypeEnum("leave_type").notNull(),
    dateRange: text("date_range").notNull(),
    days: integer("days").notNull(),
    reason: text("reason").notNull(),
    status: leaveStatusEnum("status").notNull().default("pending"),
    reviewedByEmail: text("reviewed_by_email"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("leave_requests_org_idx").on(table.organizationId),
    index("leave_requests_status_idx").on(table.status),
  ]
);

export const statutoryDeadlines = pgTable(
  "statutory_deadlines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    code: text("code").notNull(),
    dueDate: timestamp("due_date", { withTimezone: true }).notNull(),
    owner: text("owner").notNull(),
    status: statutoryStatusEnum("status").notNull().default("ready"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("statutory_deadlines_org_idx").on(table.organizationId)]
);

export const investmentCategoryEnum = pgEnum("investment_category", [
  "equity",
  "working_capital",
  "infrastructure",
  "equipment",
  "operations",
  "other",
]);

export const assetClassEnum = pgEnum("asset_class", [
  "computer",
  "movable",
  "immovable",
]);

export const assetStatusEnum = pgEnum("asset_status", [
  "active",
  "in_repair",
  "retired",
]);

export const financeScopeEnum = pgEnum("finance_scope", [
  "payroll",
  "company",
]);

export const financeEntryTypeEnum = pgEnum("finance_entry_type", [
  "received",
  "paid",
  "pending_receivable",
  "pending_payable",
]);

export const financeEntryStatusEnum = pgEnum("finance_entry_status", [
  "open",
  "settled",
]);

export const companyInvestments = pgTable(
  "company_investments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: investmentCategoryEnum("category").notNull().default("working_capital"),
    investorName: text("investor_name").notNull(),
    amountCents: integer("amount_cents").notNull().default(0),
    investedDate: timestamp("invested_date", { withTimezone: true }).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("company_investments_org_idx").on(table.organizationId)]
);

export const companyAssets = pgTable(
  "company_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    assetClass: assetClassEnum("asset_class").notNull().default("movable"),
    category: text("category").notNull(),
    serialOrTag: text("serial_or_tag"),
    location: text("location"),
    assignedTo: text("assigned_to"),
    purchaseDate: timestamp("purchase_date", { withTimezone: true }).notNull(),
    purchaseValueCents: integer("purchase_value_cents").notNull().default(0),
    currentValueCents: integer("current_value_cents").notNull().default(0),
    status: assetStatusEnum("status").notNull().default("active"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("company_assets_org_idx").on(table.organizationId),
    index("company_assets_class_idx").on(table.assetClass),
  ]
);

export const financeEntries = pgTable(
  "finance_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    scope: financeScopeEnum("scope").notNull(),
    entryType: financeEntryTypeEnum("entry_type").notNull(),
    partyName: text("party_name").notNull(),
    clientId: uuid("client_id").references(() => clients.id, {
      onDelete: "set null",
    }),
    amountCents: integer("amount_cents").notNull().default(0),
    entryDate: timestamp("entry_date", { withTimezone: true }).notNull(),
    description: text("description"),
    status: financeEntryStatusEnum("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("finance_entries_org_idx").on(table.organizationId),
    index("finance_entries_scope_idx").on(table.scope),
    index("finance_entries_client_idx").on(table.clientId),
  ]
);
