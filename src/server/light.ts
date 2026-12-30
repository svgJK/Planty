import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { lightReadings, locations, plants, plantSpecies } from "@/db/schema";
import { isUuid } from "@/lib/ids";
import { fit, levelFromLux, type Level } from "@/lib/light";
import { listRooms } from "./rooms";

export type Reading =
  | { source: "sensor"; lux?: number }
  | { source: "manual" | "camera_estimate"; level: Level; lux?: number };

const owned = (userId: string, roomId: string) => and(eq(locations.id, roomId), eq(locations.userId, userId));

/** Saves a reading and makes its level the room's current light. */
export async function recordReading(userId: string, roomId: string, reading: Reading) {
  if (!isUuid(roomId)) return false;
  let level: Level, lux: number | null = null;
  if (reading.source === "sensor") {
    if (reading.lux === undefined || !Number.isFinite(reading.lux) || reading.lux < 0 || reading.lux > 200_000) return false;
    lux = reading.lux;
    level = levelFromLux(lux);
  } else {
    level = reading.level;
  }
  return getDb().transaction(async (tx) => {
    const updated = await tx.update(locations).set({ light: level }).where(owned(userId, roomId)).returning({ id: locations.id });
    if (!updated.length) return false;
    await tx.insert(lightReadings).values({ locationId: roomId, userId, source: reading.source, level, lux });
    return true;
  });
}

export async function getRoomLight(userId: string, roomId: string) {
  if (!isUuid(roomId)) return null;
  const db = getDb();
  const [room] = await db.select().from(locations).where(owned(userId, roomId));
  if (!room) return null;
  const readings = await db.select().from(lightReadings).where(eq(lightReadings.locationId, roomId))
    .orderBy(desc(lightReadings.takenAt)).limit(10);
  const here = await db.select({ id: plants.id, nickname: plants.nickname, min: plantSpecies.lightMin, max: plantSpecies.lightMax })
    .from(plants).leftJoin(plantSpecies, eq(plantSpecies.id, plants.speciesId))
    .where(and(eq(plants.locationId, roomId), eq(plants.ownerId, userId))).orderBy(asc(plants.nickname));
  const rooms = await listRooms(userId);
  return {
    ...room,
    readings,
    plants: here.map((p) => {
      const verdict = fit(room.light, p.min, p.max);
      const better = verdict === "too_dim" || verdict === "too_bright"
        ? rooms.filter((r) => fit(r.light, p.min, p.max) === "fits").map((r) => r.name)
        : [];
      return { ...p, verdict, better };
    }),
  };
}
