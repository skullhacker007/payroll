import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local" });
config();

const DDL_STATEMENTS = [
  // Enums (idempotent)
  `DO $$ BEGIN CREATE TYPE requisition_priority AS ENUM ('low', 'medium', 'high'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE requisition_status AS ENUM ('open', 'closing_soon', 'filled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE candidate_stage AS ENUM ('applied', 'screening', 'interview', 'offer', 'hired'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE candidate_source AS ENUM ('Referral', 'LinkedIn', 'Direct', 'Agency'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE client_sla_health AS ENUM ('healthy', 'watch', 'at_risk'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE client_status AS ENUM ('active', 'onboarding', 'paused'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE leave_type AS ENUM ('Earned Leave', 'Sick Leave', 'Casual Leave'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE leave_status AS ENUM ('pending', 'approved', 'declined'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE statutory_status AS ENUM ('ready', 'due_soon', 'filed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `ALTER TYPE core.worker_status ADD VALUE IF NOT EXISTS 'deactive';`,
  `ALTER TYPE client_status ADD VALUE IF NOT EXISTS 'deactive';`,

  // Tables (matching src/db/schema.ts 1:1)
  `CREATE TABLE IF NOT EXISTS job_requisitions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title text NOT NULL,
    department text NOT NULL,
    location text NOT NULL,
    employment_type text NOT NULL DEFAULT 'Full-Time',
    priority requisition_priority NOT NULL DEFAULT 'medium',
    openings integer NOT NULL DEFAULT 1,
    applicants integer NOT NULL DEFAULT 0,
    hiring_manager text NOT NULL,
    status requisition_status NOT NULL DEFAULT 'open',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS job_requisitions_org_idx ON job_requisitions (organization_id);`,

  `CREATE TABLE IF NOT EXISTS candidates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    requisition_id uuid REFERENCES job_requisitions(id) ON DELETE SET NULL,
    name text NOT NULL,
    role_title text NOT NULL,
    department text NOT NULL,
    experience_years integer NOT NULL DEFAULT 0,
    expected_ctc_annual_cents integer NOT NULL DEFAULT 0,
    stage candidate_stage NOT NULL DEFAULT 'applied',
    source candidate_source NOT NULL DEFAULT 'Direct',
    applied_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS candidates_org_idx ON candidates (organization_id);`,
  `CREATE INDEX IF NOT EXISTS candidates_stage_idx ON candidates (stage);`,

  `CREATE TABLE IF NOT EXISTS clients (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name text NOT NULL,
    industry text NOT NULL,
    contact_name text NOT NULL,
    contact_email text NOT NULL,
    employee_count integer NOT NULL DEFAULT 0,
    monthly_retainer_cents integer NOT NULL DEFAULT 0,
    next_cycle_date timestamptz NOT NULL,
    sla_health client_sla_health NOT NULL DEFAULT 'healthy',
    status client_status NOT NULL DEFAULT 'active',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS clients_org_idx ON clients (organization_id);`,

  `CREATE TABLE IF NOT EXISTS leave_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    worker_id uuid REFERENCES workers(id) ON DELETE SET NULL,
    worker_name text NOT NULL,
    department text NOT NULL,
    leave_type leave_type NOT NULL,
    date_range text NOT NULL,
    days integer NOT NULL,
    reason text NOT NULL,
    status leave_status NOT NULL DEFAULT 'pending',
    reviewed_by_email text,
    reviewed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS leave_requests_org_idx ON leave_requests (organization_id);`,
  `CREATE INDEX IF NOT EXISTS leave_requests_status_idx ON leave_requests (status);`,

  `CREATE TABLE IF NOT EXISTS statutory_deadlines (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title text NOT NULL,
    code text NOT NULL,
    due_date timestamptz NOT NULL,
    owner text NOT NULL,
    status statutory_status NOT NULL DEFAULT 'ready',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS statutory_deadlines_org_idx ON statutory_deadlines (organization_id);`,
];

async function runMigration() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is missing in environment.");
  }

  const sql = postgres(url, { max: 1, prepare: false });
  try {
    await sql.begin(async (tx) => {
      for (const stmt of DDL_STATEMENTS) {
        await tx.unsafe(stmt);
      }
    });
    console.log("Admin schema migration complete (5 tables verified/created).");
  } finally {
    await sql.end();
  }
}

runMigration().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
