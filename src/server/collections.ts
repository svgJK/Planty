import { and, asc, count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { collectionPlants, collections, plants } from "@/db/schema";
import { isUuid } from "@/lib/ids";
import type { CollectionInput } from "@/lib/validation";
import { dropStaleAssignments } from "./access";

export function listCollections(userId: string) {
  return getDb().select({
    id: collections.id, name: collections.name, includesAllPlants: collections.includesAllPlants,
    plantCount: count(collectionPlants.plantId),
  }).from(collections).leftJoin(collectionPlants, eq(collectionPlants.collectionId, collections.id))
    .where(eq(collections.ownerId, userId)).groupBy(collections.id).orderBy(asc(collections.name));
}

export async function createCollection(userId: string, input: CollectionInput) {
  const [row] = await getDb().insert(collections).values({ ownerId: userId, name: input.name }).returning({ id: collections.id });
  return row.id;
}

/** The collection, only for its owner. */
export async function ownCollection(userId: string, collectionId: string) {
  if (!isUuid(collectionId)) return null;
  const [row] = await getDb().select().from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.ownerId, userId)));
  return row ?? null;
}

export async function getCollection(userId: string, collectionId: string) {
  const collection = await ownCollection(userId, collectionId);
  if (!collection) return null;
  const columns = { id: plants.id, nickname: plants.nickname };
  const inside = collection.includesAllPlants
    ? await getDb().select(columns).from(plants).where(eq(plants.ownerId, userId)).orderBy(asc(plants.nickname))
    : await getDb().select(columns).from(collectionPlants).innerJoin(plants, eq(plants.id, collectionPlants.plantId))
      .where(eq(collectionPlants.collectionId, collectionId)).orderBy(asc(plants.nickname));
  return { ...collection, plants: inside };
}

export async function addToCollection(userId: string, collectionId: string, plantId: string) {
  if (!isUuid(plantId) || !(await ownCollection(userId, collectionId))) return false;
  const [plant] = await getDb().select({ id: plants.id }).from(plants).where(and(eq(plants.id, plantId), eq(plants.ownerId, userId)));
  if (!plant) return false;
  await getDb().insert(collectionPlants).values({ collectionId, plantId, ownerId: userId }).onConflictDoNothing();
  return true;
}

export async function removeFromCollection(userId: string, collectionId: string, plantId: string) {
  if (!isUuid(plantId) || !(await ownCollection(userId, collectionId))) return;
  await getDb().delete(collectionPlants)
    .where(and(eq(collectionPlants.collectionId, collectionId), eq(collectionPlants.plantId, plantId)));
  await dropStaleAssignments(userId);
}

export async function deleteCollection(userId: string, collectionId: string) {
  if (!(await ownCollection(userId, collectionId))) return;
  await getDb().delete(collections).where(eq(collections.id, collectionId));
  await dropStaleAssignments(userId);
}
