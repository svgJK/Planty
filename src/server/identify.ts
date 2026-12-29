import { randomUUID } from "node:crypto";
import { and, count, eq, gt } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";
import { getDb } from "@/db";
import { identifications, images, plantPhotos } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { isUuid } from "@/lib/ids";
import type { Units } from "@/lib/units";
import type { PlantInput } from "@/lib/validation";
import { processImage } from "./images";
import { createPlant } from "./plants";
import { putFile, removeFile } from "./storage";

/* Pl@ntNet (https://my.plantnet.org). The free plan is 500 identifications a day for everyone. */
const DAILY_LIMIT_PER_PERSON = 20;

const reply = z.object({
  results: z.array(z.object({
    score: z.number(),
    species: z.object({ scientificNameWithoutAuthor: z.string(), commonNames: z.array(z.string()).nullish() }),
  })),
});

export const identificationAvailable = () => Boolean(getEnv().PLANTNET_API_KEY);

export type Identified =
  | { status: "ok"; id: string }
  | { status: "unavailable" | "no_match" | "busy" | "limit" | "failed" };

/** Asks the service about one JPEG. Never logs the request URL: it carries the key. */
export async function askPlantNet(jpeg: Buffer, fetcher: typeof fetch = fetch) {
  const env = getEnv();
  const body = new FormData();
  body.append("organs", "auto");
  body.append("images", new File([new Uint8Array(jpeg)], "plant.jpg", { type: "image/jpeg" }));
  const url = `${env.PLANTNET_API_URL ?? "https://my-api.plantnet.org"}/v2/identify/all?nb-results=5&api-key=${encodeURIComponent(env.PLANTNET_API_KEY!)}`;
  try {
    const response = await fetcher(url, { method: "POST", body, signal: AbortSignal.timeout(20_000) });
    if (response.status === 404) return { status: "no_match" as const };
    if (response.status === 429) return { status: "busy" as const };
    if (!response.ok) {
      console.error(`Plant identification failed with status ${response.status}`);
      return { status: "failed" as const, httpStatus: response.status };
    }
    const results = reply.parse(await response.json()).results
      .map((r) => ({ scientificName: r.species.scientificNameWithoutAuthor, commonNames: r.species.commonNames ?? [], score: r.score }))
      .sort((a, b) => b.score - a.score);
    return results.length ? { status: "ok" as const, results } : { status: "no_match" as const };
  } catch {
    console.error("Plant identification could not be completed");
    return { status: "failed" as const };
  }
}

export async function identifyPlant(userId: string, input: Buffer, fetcher: typeof fetch = fetch): Promise<Identified> {
  if (!identificationAvailable()) return { status: "unavailable" };
  const db = getDb();
  const [{ used }] = await db.select({ used: count() }).from(identifications)
    .where(and(eq(identifications.userId, userId), gt(identifications.createdAt, new Date(Date.now() - 86_400_000))));
  if (used >= DAILY_LIMIT_PER_PERSON) return { status: "limit" };

  const { data, info } = await processImage(input);
  const answer = await askPlantNet(await sharp(data).jpeg({ quality: 85 }).toBuffer(), fetcher);
  if (answer.status !== "ok") return { status: answer.status };

  const key = `${randomUUID()}.webp`;
  await putFile(key, data);
  try {
    return await db.transaction(async (tx) => {
      const [image] = await tx.insert(images)
        .values({ uploadedBy: userId, storageKey: key, mime: "image/webp", width: info.width, height: info.height, bytes: data.length })
        .returning({ id: images.id });
      const [row] = await tx.insert(identifications).values({ userId, imageId: image.id, provider: "plantnet", results: answer.results })
        .returning({ id: identifications.id });
      return { status: "ok" as const, id: row.id };
    });
  } catch (error) {
    await removeFile(key);
    throw error;
  }
}

export async function getIdentification(userId: string, id: string) {
  if (!isUuid(id)) return null;
  const [row] = await getDb().select().from(identifications).where(and(eq(identifications.id, id), eq(identifications.userId, userId)));
  return row ?? null;
}

/** Adds the plant and gives it the photo that was identified. */
export async function addIdentifiedPlant(userId: string, identificationId: string, input: PlantInput, units: Units) {
  const found = await getIdentification(userId, identificationId);
  if (!found) return null;
  const plantId = await createPlant(userId, input, units);
  if (!plantId) return null;
  const db = getDb();
  const [used] = await db.select({ id: plantPhotos.id }).from(plantPhotos).where(eq(plantPhotos.imageId, found.imageId));
  if (!used) await db.insert(plantPhotos).values({ plantId, imageId: found.imageId, isCover: true });
  await db.update(identifications).set({ chosenName: input.scientificName }).where(eq(identifications.id, identificationId));
  return plantId;
}

