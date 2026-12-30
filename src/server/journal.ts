import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { journalEntries, plantPhotos, user } from "@/db/schema";
import { isUuid } from "@/lib/ids";
import { toCm, type Units } from "@/lib/units";
import type { JournalInput } from "@/lib/validation";
import { can, getPlantRole } from "./access";

/** Newest first. Null when this user may not see the plant. */
export async function listEntries(userId: string, plantId: string) {
  if (!(await getPlantRole(userId, plantId))) return null;
  return getDb().select({
    id: journalEntries.id, kind: journalEntries.kind, body: journalEntries.body, heightCm: journalEntries.heightCm,
    occurredOn: journalEntries.occurredOn, authorId: journalEntries.authorId, author: user.name, imageId: plantPhotos.imageId,
  }).from(journalEntries)
    .leftJoin(user, eq(user.id, journalEntries.authorId))
    .leftJoin(plantPhotos, eq(plantPhotos.id, journalEntries.photoId))
    .where(eq(journalEntries.plantId, plantId))
    .orderBy(desc(journalEntries.occurredOn), desc(journalEntries.createdAt));
}

export async function addEntry(userId: string, plantId: string, input: JournalInput, units: Units) {
  if (!can(await getPlantRole(userId, plantId), "care")) return "forbidden";
  const { height, photoId, kind, body, occurredOn } = input;
  if (kind === "growth" && height === null) return "no_height";
  if (height === null && !body && !photoId) return "empty";
  if (photoId) {
    const [photo] = await getDb().select({ id: plantPhotos.id }).from(plantPhotos)
      .where(and(eq(plantPhotos.id, photoId), eq(plantPhotos.plantId, plantId)));
    if (!photo) return "bad_photo";
  }
  await getDb().insert(journalEntries).values({
    plantId, authorId: userId, kind, body, photoId, occurredOn: occurredOn!,
    heightCm: height === null ? null : toCm(height, units),
  });
  return "ok";
}

/** Your own entry, or any entry on a plant you may edit. */
export async function deleteEntry(userId: string, entryId: string) {
  if (!isUuid(entryId)) return false;
  const [entry] = await getDb().select().from(journalEntries).where(eq(journalEntries.id, entryId));
  if (!entry) return false;
  const role = await getPlantRole(userId, entry.plantId);
  if (!(can(role, "edit") || (entry.authorId === userId && can(role, "care")))) return false;
  await getDb().delete(journalEntries).where(eq(journalEntries.id, entryId));
  return true;
}
