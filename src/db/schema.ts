// Compatibility re-export. The schema now lives in src/db/schema/ (one file per
// PostgreSQL schema). Existing imports from "@/db/schema" keep working.
export * from "./schema/index";
