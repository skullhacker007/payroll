import {
  pgEnum,
  pgSchema,
  uuid,
  text,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { organizations } from "./core";
import { clients } from "./hr";

export const finance = pgSchema("finance");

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

export const companyInvestments = finance.table(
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

export const companyAssets = finance.table(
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

export const financeEntries = finance.table(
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
