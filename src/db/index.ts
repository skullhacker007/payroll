import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Database = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  __payrollSqlClientV3?: ReturnType<typeof postgres>;
  __payrollDrizzleDbV3?: Database;
};

/**
 * Lazy PostgreSQL connection using a single serialized connection in dev
 * so remote transaction poolers and Next.js HMR never deadlock.
 */
export function getDb(): Database {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Copy .env.example to .env.local and set your PostgreSQL URL."
    );
  }

  if (!globalForDb.__payrollSqlClientV3) {
    globalForDb.__payrollSqlClientV3 = postgres(connectionString, {
      max: 1,
      idle_timeout: 20,
      connect_timeout: 10,
      max_lifetime: 180,
      prepare: false,
      fetch_types: false,
    });
  }

  if (!globalForDb.__payrollDrizzleDbV3) {
    globalForDb.__payrollDrizzleDbV3 = drizzle(globalForDb.__payrollSqlClientV3, {
      schema,
    });
  }

  return globalForDb.__payrollDrizzleDbV3;
}

export { schema };
