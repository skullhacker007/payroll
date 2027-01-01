import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local" });
config();

async function migrate() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing.");

  const sql = postgres(url, { max: 1, prepare: false, fetch_types: false });
  try {
    await sql.unsafe(`
      DO $$ BEGIN
        CREATE TYPE investment_category AS ENUM (
          'equity',
          'working_capital',
          'infrastructure',
          'equipment',
          'operations',
          'other'
        );
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE asset_class AS ENUM ('computer', 'movable', 'immovable');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE asset_status AS ENUM ('active', 'in_repair', 'retired');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE finance_scope AS ENUM ('payroll', 'company');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE finance_entry_type AS ENUM (
          'received',
          'paid',
          'pending_receivable',
          'pending_payable'
        );
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE finance_entry_status AS ENUM ('open', 'settled');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      ALTER TABLE workers ADD COLUMN IF NOT EXISTS phone text;
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS contact_phone text;

      CREATE TABLE IF NOT EXISTS company_investments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        title text NOT NULL,
        category investment_category NOT NULL DEFAULT 'working_capital',
        investor_name text NOT NULL,
        amount_cents integer NOT NULL DEFAULT 0,
        invested_date timestamptz NOT NULL,
        notes text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS company_investments_org_idx
        ON company_investments (organization_id);

      CREATE TABLE IF NOT EXISTS company_assets (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        name text NOT NULL,
        asset_class asset_class NOT NULL DEFAULT 'movable',
        category text NOT NULL,
        serial_or_tag text,
        location text,
        assigned_to text,
        purchase_date timestamptz NOT NULL,
        purchase_value_cents integer NOT NULL DEFAULT 0,
        current_value_cents integer NOT NULL DEFAULT 0,
        status asset_status NOT NULL DEFAULT 'active',
        notes text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS company_assets_org_idx
        ON company_assets (organization_id);
      CREATE INDEX IF NOT EXISTS company_assets_class_idx
        ON company_assets (asset_class);

      CREATE TABLE IF NOT EXISTS finance_entries (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        scope finance_scope NOT NULL,
        entry_type finance_entry_type NOT NULL,
        party_name text NOT NULL,
        client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
        amount_cents integer NOT NULL DEFAULT 0,
        entry_date timestamptz NOT NULL,
        description text,
        status finance_entry_status NOT NULL DEFAULT 'open',
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS finance_entries_org_idx
        ON finance_entries (organization_id);
      CREATE INDEX IF NOT EXISTS finance_entries_scope_idx
        ON finance_entries (scope);
      CREATE INDEX IF NOT EXISTS finance_entries_client_idx
        ON finance_entries (client_id);
    `);
    console.log("Super admin schema migration completed cleanly.");
  } finally {
    await sql.end();
  }
}

migrate().catch((err) => {
  console.error("Super admin migration failed:", err);
  process.exit(1);
});
