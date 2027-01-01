import {
  pgEnum,
  pgSchema,
  uuid,
  text,
  integer,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { organizations } from "./core";

export const tax = pgSchema("tax");

export const statutoryStatusEnum = pgEnum("statutory_status", [
  "ready",
  "due_soon",
  "filed",
]);

export const statutoryDeadlines = tax.table(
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

/** One row per rule per FY, e.g. fy_key "2026-27", code "epf_employee_bps". */
export const statutoryParameters = tax.table(
  "statutory_parameters",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fyKey: text("fy_key").notNull(),
    code: text("code").notNull(),
    label: text("label").notNull(),
    valueCents: integer("value_cents"),
    valueBps: integer("value_bps"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("statutory_parameters_fy_code_uidx").on(table.fyKey, table.code),
  ]
);

/** Income-tax slabs per FY and regime. upperLimitCents null = open-ended. */
export const taxSlabs = tax.table(
  "tax_slabs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fyKey: text("fy_key").notNull(),
    regime: text("regime").notNull(),
    sortOrder: integer("sort_order").notNull(),
    upperLimitCents: integer("upper_limit_cents"),
    rateBps: integer("rate_bps").notNull(),
  },
  (table) => [index("tax_slabs_fy_idx").on(table.fyKey, table.regime)]
);

/** Statutory calendar entries shown on the employee tax page. */
export const taxCalendarEntries = tax.table(
  "tax_calendar_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    fyKey: text("fy_key").notNull(),
    dateLabel: text("date_label").notNull(),
    label: text("label").notNull(),
    status: text("status").notNull(),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [index("tax_calendar_org_fy_idx").on(table.organizationId, table.fyKey)]
);
