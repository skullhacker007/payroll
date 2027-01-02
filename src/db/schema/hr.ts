import {
  pgEnum,
  pgSchema,
  uuid,
  text,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { organizations, workers } from "./core";

export const hr = pgSchema("hr");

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
  "deactive",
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

export const jobRequisitions = hr.table(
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

export const candidates = hr.table(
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

export const clients = hr.table(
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

export const leaveRequests = hr.table(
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

/** Salary bands used by the admin salary-range charts. */
export const salaryBands = hr.table("salary_bands", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  minCents: integer("min_cents").notNull(),
  maxCents: integer("max_cents"),
  sortOrder: integer("sort_order").notNull(),
});

/** Employment engagement types and their statutory treatment. */
export const engagementTypes = hr.table("engagement_types", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  taxForm: text("tax_form").notNull(),
  epf: text("epf").notNull(),
  esi: text("esi").notNull(),
  gratuity: text("gratuity").notNull(),
  exitDocument: text("exit_document").notNull(),
  sortOrder: integer("sort_order").notNull(),
});
