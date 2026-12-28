import { and, asc, desc, eq, ilike, or } from "drizzle-orm";
import { getDb } from "@/db";
import { images, locations, plantPhotos, plants, plantSpecies } from "@/db/schema";
import { isUuid } from "@/lib/ids";
import { toCm, type Units } from "@/lib/units";
import type { PlantInput } from "@/lib/validation";
import { can, getPlantRole } from "./access";
import { removeFile } from "./storage";

/** % and _ typed by a person are letters, not wildcards. */
export const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;

export function listPlants(userId: string, filter: { q?: string; roomId?: string } = {}) {
  const q = filter.q?.trim().slice(0, 120);
  return getDb().select({
    id: plants.id, nickname: plants.nickname, commonName: plants.commonName, scientificName: plants.scientificName,
    roomName: locations.name, coverImageId: plantPhotos.imageId,
  }).from(plants)
    .leftJoin(locations, eq(locations.id, plants.locationId))
    .leftJoin(plantPhotos, and(eq(plantPhotos.plantId, plants.id), eq(plantPhotos.isCover, true)))
    .where(and(
      eq(plants.ownerId, userId),
      filter.roomId && isUuid(filter.roomId) ? eq(plants.locationId, filter.roomId) : undefined,
      q ? or(ilike(plants.nickname, likePattern(q)), ilike(plants.commonName, likePattern(q)), ilike(plants.scientificName, likePattern(q))) : undefined,
    ))
    .orderBy(asc(plants.nickname), asc(plants.createdAt));
}

export async function getPlant(userId: string, plantId: string) {
  const role = await getPlantRole(userId, plantId);
  if (!role) return null;
  const db = getDb();
  const [row] = await db.select({ plant: plants, roomName: locations.name }).from(plants)
    .leftJoin(locations, eq(locations.id, plants.locationId)).where(eq(plants.id, plantId));
  if (!row) return null;
  const photos = await db.select({ id: plantPhotos.id, imageId: plantPhotos.imageId, isCover: plantPhotos.isCover, takenAt: plantPhotos.takenAt })
    .from(plantPhotos).where(eq(plantPhotos.plantId, plantId)).orderBy(desc(plantPhotos.takenAt));
  return { ...row, role, photos };
}

async function roomBelongsTo(ownerId: string, roomId: string | null) {
  if (!roomId) return true;
  const [room] = await getDb().select({ id: locations.id }).from(locations)
    .where(and(eq(locations.id, roomId), eq(locations.userId, ownerId)));
  return Boolean(room);
}

function columns(input: PlantInput, units: Units) {
  const { potDiameter, potHeight, height, hasDrainage, ...rest } = input;
  const cm = (v: number | null) => (v === null ? null : toCm(v, units));
  return {
    ...rest,
    potDiameterCm: cm(potDiameter),
    potHeightCm: cm(potHeight),
    heightCm: cm(height),
    hasDrainage: hasDrainage === null ? null : hasDrainage === "yes",
  };
}

/** A catalogue plant supplies any names left blank; an unknown id is dropped. */
async function withSpecies(input: PlantInput): Promise<PlantInput> {
  if (!input.speciesId) return input;
  const [species] = await getDb().select({ scientificName: plantSpecies.scientificName, commonNames: plantSpecies.commonNames })
    .from(plantSpecies).where(eq(plantSpecies.id, input.speciesId));
  if (!species) return { ...input, speciesId: null };
  return { ...input, scientificName: input.scientificName ?? species.scientificName, commonName: input.commonName ?? species.commonNames[0] ?? null };
}

export async function createPlant(userId: string, input: PlantInput, units: Units) {
  if (!(await roomBelongsTo(userId, input.locationId))) return null;
  const [row] = await getDb().insert(plants).values({ ...columns(await withSpecies(input), units), ownerId: userId }).returning({ id: plants.id });
  return row.id;
}

export async function updatePlant(userId: string, plantId: string, input: PlantInput, units: Units): Promise<"ok" | "not_found" | "bad_room"> {
  if (!can(await getPlantRole(userId, plantId), "edit")) return "not_found";
  const [plant] = await getDb().select({ ownerId: plants.ownerId, speciesId: plants.speciesId, commonName: plants.commonName, scientificName: plants.scientificName })
    .from(plants).where(eq(plants.id, plantId));
  if (!(await roomBelongsTo(plant.ownerId, input.locationId))) return "bad_room";
  // Changing the plant type replaces the old type's names, unless the person typed new ones.
  const changed = input.speciesId && input.speciesId !== plant.speciesId;
  const named = changed
    ? { ...input, commonName: input.commonName === plant.commonName ? null : input.commonName, scientificName: input.scientificName === plant.scientificName ? null : input.scientificName }
    : input;
  await getDb().update(plants).set(columns(await withSpecies(named), units)).where(eq(plants.id, plantId));
  return "ok";
}

export async function deletePlant(userId: string, plantId: string) {
  if (!can(await getPlantRole(userId, plantId), "manage")) return false;
  const keys = await getDb().transaction(async (tx) => {
    const files = await tx.select({ id: images.id, key: images.storageKey }).from(plantPhotos)
      .innerJoin(images, eq(images.id, plantPhotos.imageId)).where(eq(plantPhotos.plantId, plantId));
    await tx.delete(plants).where(eq(plants.id, plantId));
    for (const f of files) await tx.delete(images).where(eq(images.id, f.id));
    return files.map((f) => f.key);
  });
  await Promise.all(keys.map(removeFile));
  return true;
}
