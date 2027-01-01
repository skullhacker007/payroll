import {
  pgSchema,
  text,
  timestamp,
  jsonb,
  index,
  uuid,
} from "drizzle-orm/pg-core";
import { autonomyLevelEnum, organizations } from "./core";

export const agents = pgSchema("agents");

/* Agent configuration (replaces AGENT_BLUEPRINTS in code) */

export const agentBlueprints = agents.table(
  "agent_blueprints",
  {
    id: text("id").primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    role: text("role").notNull(),
    department: text("department").notNull(),
    description: text("description").notNull(),
    autonomyLevel: autonomyLevelEnum("autonomy_level").notNull(),
    requiresHumanApprovalFor: jsonb("requires_human_approval_for")
      .$type<string[]>()
      .notNull(),
    model: text("model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("agent_blueprints_org_idx").on(table.organizationId)]
);
