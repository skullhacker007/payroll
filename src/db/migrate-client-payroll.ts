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
      ALTER TABLE workers
      ADD COLUMN IF NOT EXISTS client_id uuid REFERENCES clients(id) ON DELETE SET NULL;
    `);
    await sql.unsafe(`
      CREATE INDEX IF NOT EXISTS workers_client_idx ON workers (client_id);
    `);
    console.log("Added workers.client_id column & index cleanly.");
  } finally {
    await sql.end();
  }
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
