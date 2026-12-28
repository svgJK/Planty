import { asc, eq, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { plantSpecies } from "@/db/schema";
import { likePattern } from "./plants";

export function listSpecies(filter: { q?: string; petSafe?: boolean } = {}) {
  const q = filter.q?.trim().slice(0, 120);
  const pattern = q ? likePattern(q) : null;
  return getDb().select().from(plantSpecies).where(sql.join([
    filter.petSafe ? eq(plantSpecies.toxicityPets, "non_toxic") : sql`true`,
    pattern ? or(sql`${plantSpecies.scientificName} ilike ${pattern}`, sql`array_to_string(${plantSpecies.commonNames}, ' ') ilike ${pattern}`)! : sql`true`,
  ], sql` and `)).orderBy(asc(plantSpecies.scientificName));
}

export async function getSpecies(slug: string) {
  const [row] = await getDb().select().from(plantSpecies).where(eq(plantSpecies.slug, slug));
  return row ?? null;
}

/** Matches an identification result to the catalogue by scientific name, or its genus entry. */
export async function findSpeciesByName(scientificName: string) {
  const name = scientificName.trim().toLowerCase();
  const rows = await listSpecies();
  return rows.find((r) => r.scientificName.toLowerCase() === name)
    ?? rows.find((r) => !r.scientificName.includes(" ") && name.startsWith(`${r.scientificName.toLowerCase()} `))
    ?? null;
}

export const speciesLabel = (s: { commonNames: string[]; scientificName: string }) =>
  s.commonNames[0] ? `${s.commonNames[0]} (${s.scientificName})` : s.scientificName;
