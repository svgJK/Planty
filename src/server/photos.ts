import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { images, plantPhotos } from "@/db/schema";
import { isUuid } from "@/lib/ids";
import { can, getPlantRole } from "./access";
import { processImage } from "./images";
import { putFile, readStored, removeFile } from "./storage";

export async function addPhoto(userId: string, plantId: string, input: Buffer) {
  if (!can(await getPlantRole(userId, plantId), "edit")) return null;
  const { data, info } = await processImage(input);
  const key = `${randomUUID()}.webp`;
  await putFile(key, data);
  try {
    return await getDb().transaction(async (tx) => {
      const [image] = await tx.insert(images)
        .values({ uploadedBy: userId, storageKey: key, mime: "image/webp", width: info.width, height: info.height, bytes: data.length })
        .returning({ id: images.id });
      const [existing] = await tx.select({ id: plantPhotos.id }).from(plantPhotos)
        .where(and(eq(plantPhotos.plantId, plantId), eq(plantPhotos.isCover, true)));
      const [photo] = await tx.insert(plantPhotos).values({ plantId, imageId: image.id, isCover: !existing }).returning();
      return photo;
    });
  } catch (error) {
    await removeFile(key);
    throw error;
  }
}

/** The photo, only if this user may edit its plant. */
async function editablePhoto(userId: string, photoId: string) {
  if (!isUuid(photoId)) return null;
  const [row] = await getDb().select({ plantId: plantPhotos.plantId, imageId: plantPhotos.imageId, isCover: plantPhotos.isCover, key: images.storageKey })
    .from(plantPhotos).innerJoin(images, eq(images.id, plantPhotos.imageId)).where(eq(plantPhotos.id, photoId));
  return row && can(await getPlantRole(userId, row.plantId), "edit") ? row : null;
}

export async function setCover(userId: string, photoId: string) {
  const photo = await editablePhoto(userId, photoId);
  if (!photo) return false;
  await getDb().transaction(async (tx) => {
    await tx.update(plantPhotos).set({ isCover: false }).where(eq(plantPhotos.plantId, photo.plantId));
    await tx.update(plantPhotos).set({ isCover: true }).where(eq(plantPhotos.id, photoId));
  });
  return true;
}

export async function removePhoto(userId: string, photoId: string) {
  const photo = await editablePhoto(userId, photoId);
  if (!photo) return false;
  await getDb().transaction(async (tx) => {
    await tx.delete(images).where(eq(images.id, photo.imageId));
    if (!photo.isCover) return;
    const [next] = await tx.select({ id: plantPhotos.id }).from(plantPhotos)
      .where(eq(plantPhotos.plantId, photo.plantId)).orderBy(desc(plantPhotos.takenAt)).limit(1);
    if (next) await tx.update(plantPhotos).set({ isCover: true }).where(eq(plantPhotos.id, next.id));
  });
  await removeFile(photo.key);
  return true;
}

/** A plant photo follows the plant's permissions; an unattached upload is its uploader's only. */
export async function readImage(userId: string, imageId: string) {
  if (!isUuid(imageId)) return null;
  const [row] = await getDb().select({ key: images.storageKey, uploadedBy: images.uploadedBy, plantId: plantPhotos.plantId })
    .from(images).leftJoin(plantPhotos, eq(plantPhotos.imageId, images.id)).where(eq(images.id, imageId));
  if (!row) return null;
  const allowed = row.plantId ? can(await getPlantRole(userId, row.plantId), "read") : row.uploadedBy === userId;
  return allowed ? readStored(row.key) : null;
}
