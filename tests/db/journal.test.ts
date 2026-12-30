import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { collectionSchema, journalSchema, plantSchema } from "@/lib/validation";
import { addToCollection, createCollection, deleteCollection, getCollection, listCollections, removeFromCollection } from "@/server/collections";
import { addEntry, deleteEntry, listEntries } from "@/server/journal";
import { createPlant, getPlant } from "@/server/plants";

const ana = randomUUID(), ben = randomUUID();
let fern: string, aloe: string, bens: string;
const entry = (values: Record<string, string>) => journalSchema.parse({ kind: "note", occurredOn: "2026-12-01", ...values });

beforeAll(async () => {
  await getDb().insert(user).values([ana, ben].map((id) => ({ id, name: "N", email: `${id}@test.local` })));
  const make = async (owner: string, nickname: string) => (await createPlant(owner, plantSchema.parse({ nickname }), "metric"))!;
  [fern, aloe, bens] = [await make(ana, "Fern"), await make(ana, "Aloe"), await make(ben, "Ivy")];
});
afterAll(async () => { await getDb().delete(user).where(inArray(user.id, [ana, ben])); });

describe("journal", () => {
  it("stores measurements in centimetres, newest first, for this plant's people only", async () => {
    expect(await addEntry(ana, fern, entry({ kind: "growth", height: "10" }), "imperial")).toBe("ok");
    expect(await addEntry(ana, fern, entry({ body: "New leaf", occurredOn: "2026-12-05" }), "metric")).toBe("ok");
    const entries = await listEntries(ana, fern);
    expect(entries?.map((e) => e.body ?? e.heightCm)).toEqual(["New leaf", 25.4]);
    expect(await listEntries(ben, fern)).toBeNull();
    expect(await addEntry(ben, fern, entry({ body: "x" }), "metric")).toBe("forbidden");
    expect(await deleteEntry(ben, entries![0].id)).toBe(false);
    expect(await deleteEntry(ana, entries![0].id)).toBe(true);
  });

  it("refuses an entry with nothing in it, or another plant's photo", async () => {
    expect(await addEntry(ana, fern, entry({}), "metric")).toBe("empty");
    expect(await addEntry(ana, fern, entry({ kind: "growth", body: "taller" }), "metric")).toBe("no_height");
    expect(await addEntry(ana, fern, entry({ body: "x", photoId: randomUUID() }), "metric")).toBe("bad_photo");
  });
});

describe("collections", () => {
  it("groups only the owner's plants and deleting one keeps them", async () => {
    const id = await createCollection(ana, collectionSchema.parse({ name: "Balcony" }));
    expect(await addToCollection(ana, id, fern)).toBe(true);
    expect(await addToCollection(ana, id, bens)).toBe(false);
    expect(await addToCollection(ben, id, bens)).toBe(false);
    expect((await getCollection(ana, id))?.plants.map((p) => p.nickname)).toEqual(["Fern"]);
    expect(await getCollection(ben, id)).toBeNull();
    expect((await listCollections(ana))[0].plantCount).toBe(1);
    await addToCollection(ana, id, aloe);
    await removeFromCollection(ana, id, fern);
    expect((await getCollection(ana, id))?.plants.map((p) => p.nickname)).toEqual(["Aloe"]);
    await deleteCollection(ana, id);
    expect(await listCollections(ana)).toEqual([]);
    expect(await getPlant(ana, aloe)).not.toBeNull();
  });
});
