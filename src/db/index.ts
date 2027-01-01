import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Database = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  sqlClient?: ReturnType<typeof postgres>;
  drizzleDb?: Database;
};

/**
 * Lazy PostgreSQL connection so builds and static analysis succeed
 * even before DATABASE_URL is configured locally.
 */
export function getDb(): Database {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Copy .env.example to .env.local and set your PostgreSQL URL."
    );
  }

  if (!globalForDb.sqlClient) {
    globalForDb.sqlClient = postgres(connectionString, {
      max: 10,
      prepare: false,
    });
  }

  if (!globalForDb.drizzleDb) {
    globalForDb.drizzleDb = drizzle(globalForDb.sqlClient, { schema });
  }

  return globalForDb.drizzleDb;
}

export { schema };
