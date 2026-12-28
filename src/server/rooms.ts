import { and, asc, count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { locations, plants } from "@/db/schema";
import { isUuid } from "@/lib/ids";
import { toCelsius, type Units } from "@/lib/units";
import type { RoomInput } from "@/lib/validation";

export function listRooms(userId: string) {
  return getDb().select({
    id: locations.id, name: locations.name, placement: locations.placement, light: locations.light,
    humidity: locations.humidity, temperatureC: locations.temperatureC, plantCount: count(plants.id),
  }).from(locations).leftJoin(plants, eq(plants.locationId, locations.id))
    .where(eq(locations.userId, userId)).groupBy(locations.id).orderBy(asc(locations.name));
}

/** Creates, or updates when `roomId` is given. */
export async function saveRoom(userId: string, input: RoomInput, units: Units, roomId?: string): Promise<"ok" | "name_taken" | "not_found"> {
  const { temperature, ...rest } = input;
  const values = { ...rest, temperatureC: temperature === null ? null : toCelsius(temperature, units) };
  try {
    if (roomId === undefined) {
      await getDb().insert(locations).values({ ...values, userId });
      return "ok";
    }
    if (!isUuid(roomId)) return "not_found";
    const updated = await getDb().update(locations).set(values)
      .where(and(eq(locations.id, roomId), eq(locations.userId, userId))).returning({ id: locations.id });
    return updated.length ? "ok" : "not_found";
  } catch (error) {
    if ((error as { cause?: { constraint?: string } }).cause?.constraint === "locations_user_name_uq") return "name_taken";
    throw error;
  }
}

export async function deleteRoom(userId: string, roomId: string) {
  if (!isUuid(roomId)) return;
  await getDb().delete(locations).where(and(eq(locations.id, roomId), eq(locations.userId, userId)));
}
