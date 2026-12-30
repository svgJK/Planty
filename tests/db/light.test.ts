import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/db";
import { locations, plantSpecies, user } from "@/db/schema";
import { plantSchema, roomSchema } from "@/lib/validation";
import { getRoomLight, recordReading } from "@/server/light";
import { createPlant } from "@/server/plants";
import { listRooms, saveRoom } from "@/server/rooms";

const ana = randomUUID(), ben = randomUUID();
let dim: string, sunny: string;

beforeAll(async () => {
  await getDb().insert(user).values([ana, ben].map((id) => ({ id, name: "N", email: `${id}@test.local` })));
  for (const [name, light] of [["Hall", "low"], ["Window", "bright_indirect"]]) {
    await saveRoom(ana, roomSchema.parse({ name, placement: "indoor", light }), "metric");
  }
  [dim, sunny] = (await listRooms(ana)).map((r) => r.id);
});
afterAll(async () => { await getDb().delete(user).where(inArray(user.id, [ana, ben])); });

describe("room light", () => {
  it("records a reading, keeps lux only from a sensor and updates the room", async () => {
    expect(await recordReading(ana, dim, { source: "sensor", lux: 300 })).toBe(true);
    expect(await recordReading(ana, dim, { source: "manual", level: "medium", lux: 999 })).toBe(true);
    const room = (await getRoomLight(ana, dim))!;
    expect(room.readings.map((r) => [r.source, r.level, r.lux])).toEqual([["manual", "medium", null], ["sensor", "low", 300]]);
    expect((await getDb().select().from(locations).where(eq(locations.id, dim)))[0].light).toBe("medium");
  });

  it("is only for the room's owner", async () => {
    expect(await recordReading(ben, dim, { source: "manual", level: "direct" })).toBe(false);
    expect(await getRoomLight(ben, dim)).toBeNull();
    expect(await recordReading(ana, dim, { source: "sensor" })).toBe(false);
  });

  it("says which plants suit the room and where else to put them", async () => {
    const [species] = await getDb().select().from(plantSpecies).where(eq(plantSpecies.lightMin, "bright_indirect")).limit(1);
    await createPlant(ana, plantSchema.parse({ nickname: "Sunlover", speciesId: species.id, locationId: dim }), "metric");
    const room = (await getRoomLight(ana, dim))!;
    expect(room.plants).toEqual([expect.objectContaining({ nickname: "Sunlover", verdict: "too_dim", better: ["Window"] })]);
    expect(room.id).not.toBe(sunny);
  });
});
