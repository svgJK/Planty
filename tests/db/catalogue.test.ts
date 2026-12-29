import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, describe, expect, it } from "vitest";
import species from "../../data/species.json";
import { seedSpecies } from "@/db/seed-species";
import { plantSpecies } from "@/db/schema";
import { findSpeciesByName, listSpecies } from "@/server/species";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);
afterAll(() => pool.end());

describe("plant catalogue", () => {
  it("cites a source for every species and never guesses that a plant is pet safe", () => {
    for (const entry of species) {
      expect(entry.sources.length, entry.slug).toBeGreaterThan(0);
      for (const source of entry.sources) expect(source.url).toMatch(/^https:\/\//);
      if (entry.toxicityPets === "non_toxic") expect(entry.toxicityNote, entry.slug).toMatch(/non-toxic/);
    }
  });

  it("can be loaded twice without duplicates", async () => {
    await seedSpecies(db);
    await seedSpecies(db);
    const rows = await db.select().from(plantSpecies);
    expect(rows.filter((r) => species.some((s) => s.slug === r.slug))).toHaveLength(species.length);
  });

  it("searches by scientific or common name, filters pet safe, and matches a genus entry", async () => {
    await seedSpecies(db);
    const names = async (filter: Parameters<typeof listSpecies>[0]) => (await listSpecies(filter)).map((r) => r.scientificName);
    expect(await names({ q: "epipremnum" })).toContain("Epipremnum aureum");
    expect(await names({ q: "snake plant" })).toContain("Dracaena trifasciata");
    expect(await names({ petSafe: true })).toContain("Chlorophytum comosum");
    expect(await names({ petSafe: true })).not.toContain("Aloe vera");
    expect((await findSpeciesByName("Spathiphyllum wallisii"))?.scientificName).toBe("Spathiphyllum");
  });
});
