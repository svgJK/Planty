import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import species from "../../data/species.json";
import { plantSpecies } from "./schema";

type Row = typeof plantSpecies.$inferInsert;

/** Safe to run on every deploy: adds new catalogue entries and refreshes existing ones. */
export async function seedSpecies<T extends Record<string, unknown>>(db: NodePgDatabase<T>) {
  const rows = species as Row[];
  const columns = Object.keys(rows[0]) as (keyof typeof plantSpecies.$inferSelect)[];
  const set = Object.fromEntries(columns.filter((c) => c !== "slug").map((c) => [c, sql.raw(`excluded.${plantSpecies[c].name}`)]));
  await db.insert(plantSpecies).values(rows).onConflictDoUpdate({ target: plantSpecies.slug, set });
  return rows.length;
}
