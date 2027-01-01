import {
  pgSchema,
  uuid,
  text,
  integer,
  boolean,
  date,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { workers } from "./core";

export const employee = pgSchema("employee");

/* Employee lifecycle records (one set per worker) */

export const employeeProfiles = employee.table("employee_profiles", {
  workerId: uuid("worker_id")
    .primaryKey()
    .references(() => workers.id, { onDelete: "cascade" }),
  employeeCode: text("employee_code").notNull().unique(),
  designation: text("designation").notNull(),
  employmentType: text("employment_type").notNull(),
  workLocation: text("work_location").notNull(),
  managerName: text("manager_name"),
  managerRole: text("manager_role"),
  dateOfJoining: date("date_of_joining", { mode: "string" }).notNull(),
  confirmationDate: date("confirmation_date", { mode: "string" }),
  dateOfBirth: date("date_of_birth", { mode: "string" }),
  bloodGroup: text("blood_group"),
  emergencyContactName: text("emergency_contact_name"),
  emergencyContactRelation: text("emergency_contact_relation"),
  emergencyContactPhone: text("emergency_contact_phone"),
  panMask: text("pan_mask"),
  aadhaarMask: text("aadhaar_mask"),
  uanMask: text("uan_mask"),
  pfMemberId: text("pf_member_id"),
  esiIpNumber: text("esi_ip_number"),
  esiApplicable: boolean("esi_applicable").notNull().default(false),
  taxRegime: text("tax_regime").notNull().default("new"),
  bankName: text("bank_name"),
  bankAccountMask: text("bank_account_mask"),
  bankIfsc: text("bank_ifsc"),
  bankVerified: boolean("bank_verified").notNull().default(false),
  noticePeriodDays: integer("notice_period_days").notNull().default(0),
  earnedLeaveBalanceDays: integer("earned_leave_balance_days").notNull().default(0),
  sickLeaveBalanceDays: integer("sick_leave_balance_days").notNull().default(0),
  casualLeaveBalanceDays: integer("casual_leave_balance_days").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const insurancePolicies = employee.table(
  "insurance_policies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    insurer: text("insurer").notNull(),
    policyNumber: text("policy_number").notNull(),
    tpaName: text("tpa_name"),
    ecardId: text("ecard_id"),
    sumInsuredCents: integer("sum_insured_cents").notNull().default(0),
    employeePremiumCents: integer("employee_premium_cents").notNull().default(0),
    employerPremiumCents: integer("employer_premium_cents").notNull().default(0),
    validFrom: date("valid_from", { mode: "string" }).notNull(),
    validTo: date("valid_to", { mode: "string" }).notNull(),
    coveredMemberCount: integer("covered_member_count").notNull().default(0),
    status: text("status").notNull(),
  },
  (table) => [index("insurance_policies_worker_idx").on(table.workerId)]
);

export const familyMembers = employee.table(
  "family_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    relationship: text("relationship").notNull(),
    dateOfBirth: date("date_of_birth", { mode: "string" }),
    bloodGroup: text("blood_group"),
    isDependent: boolean("is_dependent").notNull().default(false),
    coveredUnderHealthInsurance: boolean("covered_under_health_insurance")
      .notNull()
      .default(false),
    aadhaarMask: text("aadhaar_mask"),
  },
  (table) => [index("family_members_worker_idx").on(table.workerId)]
);

export const nominees = employee.table(
  "nominees",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    scheme: text("scheme").notNull(),
    nomineeName: text("nominee_name").notNull(),
    relationship: text("relationship").notNull(),
    sharePercent: integer("share_percent").notNull(),
    dateOfBirth: date("date_of_birth", { mode: "string" }),
    isMinor: boolean("is_minor").notNull().default(false),
    guardianName: text("guardian_name"),
    kycStatus: text("kyc_status").notNull(),
  },
  (table) => [index("nominees_worker_idx").on(table.workerId)]
);

export const salaryRevisions = employee.table(
  "salary_revisions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    effectiveDate: date("effective_date", { mode: "string" }).notNull(),
    label: text("label").notNull(),
    previousMonthlyGrossCents: integer("previous_monthly_gross_cents"),
    newMonthlyGrossCents: integer("new_monthly_gross_cents").notNull(),
    note: text("note").notNull(),
  },
  (table) => [index("salary_revisions_worker_idx").on(table.workerId)]
);

export const lifecycleMilestones = employee.table(
  "lifecycle_milestones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    dateLabel: text("date_label").notNull(),
    description: text("description").notNull(),
    status: text("status").notNull(),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [index("lifecycle_milestones_worker_idx").on(table.workerId)]
);

export const onboardingItems = employee.table(
  "onboarding_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    category: text("category").notNull(),
    verifiedDate: text("verified_date"),
    status: text("status").notNull(),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [index("onboarding_items_worker_idx").on(table.workerId)]
);

export const employeeDocuments = employee.table(
  "employee_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull(),
    referenceNo: text("reference_no"),
    issuedDate: text("issued_date"),
    status: text("status").notNull(),
  },
  (table) => [index("employee_documents_worker_idx").on(table.workerId)]
);

export const workerAssets = employee.table(
  "worker_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    item: text("item").notNull(),
    brandModel: text("brand_model").notNull(),
    serialMask: text("serial_mask"),
    assignedDate: date("assigned_date", { mode: "string" }).notNull(),
    condition: text("condition").notNull(),
  },
  (table) => [index("worker_assets_worker_idx").on(table.workerId)]
);

export const employeeRewards = employee.table(
  "employee_rewards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    partner: text("partner").notNull(),
    valueLabel: text("value_label").notNull(),
    validUntil: date("valid_until", { mode: "string" }),
    status: text("status").notNull(),
  },
  (table) => [index("employee_rewards_worker_idx").on(table.workerId)]
);

/** Reporting-line view: manager, self and peers for an employee. */
export const teamLinks = employee.table(
  "team_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    role: text("role").notNull(),
    department: text("department").notNull(),
    level: text("level").notNull(),
  },
  (table) => [index("team_links_worker_idx").on(table.workerId)]
);

/** Quarterly Form 24Q filing receipts per employee and FY. */
export const tdsQuarterFilings = employee.table(
  "tds_quarter_filings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workerId: uuid("worker_id")
      .notNull()
      .references(() => workers.id, { onDelete: "cascade" }),
    fyKey: text("fy_key").notNull(),
    quarter: text("quarter").notNull(),
    periodRange: text("period_range").notNull(),
    receiptNumber: text("receipt_number"),
    status: text("status").notNull(),
  },
  (table) => [index("tds_quarter_filings_worker_fy_idx").on(table.workerId, table.fyKey)]
);
