import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";

const globalStore = globalThis as unknown as { plantyDb?: NodePgDatabase<typeof schema> };

/** Lazy, so `next build` does not need a database. */
export function getDb() {
  globalStore.plantyDb ??= drizzle(new Pool({ connectionString: getEnv().DATABASE_URL }), { schema });
  return globalStore.plantyDb;
}
