import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { inArray } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/db";
import { collectionMembers, collectionPlants, collections, user } from "@/db/schema";
import { likePattern, createPlant, deletePlant, getPlant, listPlants, updatePlant } from "@/server/plants";
import { addPhoto, readImage, removePhoto } from "@/server/photos";
import { deleteRoom, listRooms, saveRoom } from "@/server/rooms";
import { getPlantRole, can } from "@/server/access";
import { getPreferences, saveAccount, savePreferences } from "@/server/preferences";
import { InvalidImage, processImage } from "@/server/images";
import { plantSchema, preferencesSchema, roomSchema } from "@/lib/validation";

const ids = { ana: randomUUID(), ben: randomUUID(), cy: randomUUID(), dee: randomUUID() };
let uploads: string;

beforeAll(async () => {
  uploads = await mkdtemp(path.join(os.tmpdir(), "planty-test-"));
  process.env.UPLOAD_DIR = uploads;
  await getDb().insert(user).values(Object.values(ids).map((id) => ({ id, name: "Test", email: `${id}@test.local` })));
});
afterAll(async () => {
  await getDb().delete(user).where(inArray(user.id, Object.values(ids)));
  await rm(uploads, { recursive: true, force: true });
});

const plant = (nickname: string, extra: Record<string, string> = {}) => plantSchema.parse({ nickname, ...extra });
const room = (name: string) => roomSchema.parse({ name, placement: "indoor" });
const picture = () => sharp({ create: { width: 40, height: 20, channels: 3, background: "#2a6b3f" } });

describe("plants belong to their owner", () => {
  it("hides, refuses edits and refuses deletion for a stranger", async () => {
    const id = (await createPlant(ids.ana, plant("Monty"), "metric"))!;
    expect(await getPlant(ids.ben, id)).toBeNull();
    expect(await updatePlant(ids.ben, id, plant("Stolen"), "metric")).toBe("not_found");
    expect(await deletePlant(ids.ben, id)).toBe(false);
    expect((await listPlants(ids.ben))).toEqual([]);
    expect((await getPlant(ids.ana, id))!.plant.nickname).toBe("Monty");
  });
  it("treats a malformed id as not found", async () => {
    expect(await getPlant(ids.ana, "1 or 1=1")).toBeNull();
  });
  it("refuses another user's room", async () => {
    await saveRoom(ids.ben, room("Ben's study"), "metric");
    const [bens] = await listRooms(ids.ben);
    expect(await createPlant(ids.ana, plant("Sneaky", { locationId: bens.id }), "metric")).toBeNull();
  });
  it("stores imperial sizes as centimetres", async () => {
    const id = (await createPlant(ids.ana, plant("Inchworm", { potDiameter: "10" }), "imperial"))!;
    expect((await getPlant(ids.ana, id))!.plant.potDiameterCm).toBeCloseTo(25.4);
  });
  it("searches names case-insensitively and takes % literally", async () => {
    await createPlant(ids.cy, plant("Spike", { scientificName: "Aloe vera" }), "metric");
    await createPlant(ids.cy, plant("100% Fern"), "metric");
    expect((await listPlants(ids.cy, { q: "ALOE" })).map((p) => p.nickname)).toEqual(["Spike"]);
    expect((await listPlants(ids.cy, { q: "%" })).map((p) => p.nickname)).toEqual(["100% Fern"]);
    expect(likePattern("a_b")).toBe("%a\\_b%");
  });
});

describe("rooms", () => {
  it("reports a duplicate name and keeps plants when a room goes", async () => {
    expect(await saveRoom(ids.cy, room("Porch"), "metric")).toBe("ok");
    expect(await saveRoom(ids.cy, room("Porch"), "metric")).toBe("name_taken");
    const [porch] = await listRooms(ids.cy);
    const id = (await createPlant(ids.cy, plant("Porch pal", { locationId: porch.id }), "metric"))!;
    expect(await saveRoom(ids.ben, room("Mine now"), "metric", porch.id)).toBe("not_found");
    await deleteRoom(ids.ben, porch.id);
    expect(await listRooms(ids.cy)).toHaveLength(1);
    await deleteRoom(ids.cy, porch.id);
    expect((await getPlant(ids.cy, id))!.plant.locationId).toBeNull();
  });
});

describe("sharing roles", () => {
  it.each(["viewer", "caretaker", "editor"] as const)("gives a %s exactly that access", async (role) => {
    const id = (await createPlant(ids.ana, plant(`Shared ${role}`), "metric"))!;
    const [c] = await getDb().insert(collections).values({ ownerId: ids.ana, name: role }).returning();
    await getDb().insert(collectionPlants).values({ collectionId: c.id, plantId: id, ownerId: ids.ana });
    await getDb().insert(collectionMembers).values({ collectionId: c.id, userId: ids.dee, role });
    expect(await getPlantRole(ids.dee, id)).toBe(role);
    expect(await updatePlant(ids.dee, id, plant("Renamed"), "metric")).toBe(role === "editor" ? "ok" : "not_found");
    expect(await deletePlant(ids.dee, id)).toBe(false);
  });
  it("follows the permission table", () => {
    expect(can("caretaker", "care")).toBe(true);
    expect(can("caretaker", "edit")).toBe(false);
    expect(can("editor", "manage")).toBe(false);
    expect(can(null, "read")).toBe(false);
  });
});

describe("photos", () => {
  it("refuses a file that only pretends to be a picture", async () => {
    await expect(processImage(Buffer.from("<svg onload=alert(1)>"))).rejects.toThrow(InvalidImage);
    await expect(processImage(Buffer.alloc(9 * 1024 * 1024))).rejects.toThrow(/8 MB/);
  });
  it("removes camera metadata and turns the picture upright", async () => {
    const source = await picture().withExif({ IFD0: { Model: "SecretCam" } }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const { data, info } = await processImage(source);
    const meta = await sharp(data).metadata();
    expect(meta.exif).toBeUndefined();
    expect([info.width, info.height]).toEqual([20, 40]);
  });
  it("is private to the plant and leaves no files behind", async () => {
    const id = (await createPlant(ids.ana, plant("Photogenic"), "metric"))!;
    const jpeg = await picture().jpeg().toBuffer();
    expect(await addPhoto(ids.ben, id, jpeg)).toBeNull();
    const first = (await addPhoto(ids.ana, id, jpeg))!;
    await addPhoto(ids.ana, id, jpeg);
    expect(first.isCover).toBe(true);
    expect(await readImage(ids.ben, first.imageId)).toBeNull();
    expect(await readImage(ids.ana, first.imageId)).toBeInstanceOf(Buffer);
    expect(await removePhoto(ids.ben, first.id)).toBe(false);
    expect(await removePhoto(ids.ana, first.id)).toBe(true);
    expect((await getPlant(ids.ana, id))!.photos.map((p) => p.isCover)).toEqual([true]);
    await deletePlant(ids.ana, id);
    expect(await readdir(uploads)).toEqual([]);
  });
});

describe("settings", () => {
  const input = preferencesSchema.parse({ units: "imperial", experience: "expert", timezone: "Asia/Jakarta", reminderHour: "7", latitude: "-6.2", longitude: "106.8" });
  it("saves and reloads preferences", async () => {
    await savePreferences(ids.ana, input, ["mist"]);
    expect(await getPreferences(ids.ana)).toMatchObject({ units: "imperial", timezone: "Asia/Jakarta", reminderHour: 7, mutedTaskTypes: ["mist"] });
  });
  it("rejects half a coordinate and a made-up time zone", () => {
    expect(preferencesSchema.safeParse({ ...input, longitude: "" }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...input, timezone: "Mars/Olympus" }).success).toBe(false);
  });
  it("reports a taken username", async () => {
    expect(await saveAccount(ids.ana, { name: "Ana", handle: "fern_fan", bio: null })).toBe("ok");
    expect(await saveAccount(ids.ben, { name: "Ben", handle: "fern_fan", bio: null })).toBe("handle_taken");
  });
});
