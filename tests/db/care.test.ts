import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { getDb } from "@/db";
import { seedSpecies } from "@/db/seed-species";
import { plantSpecies, user } from "@/db/schema";
import { addDays } from "@/lib/care";
import { plantSchema } from "@/lib/validation";
import { addSchedule, completeTask, getAgenda, getPlantCare, reportSoil, skipTask, snoozeTask, updateSchedule } from "@/server/care";
import { createPlant, getPlant, updatePlant } from "@/server/plants";

const ana = randomUUID(), ben = randomUUID();
const now = new Date("2026-03-10T12:00:00Z"), today = "2026-03-10";
const later = (days: number) => new Date(now.getTime() + days * 86_400_000);
let monstera: string;

beforeAll(async () => {
  process.env.WEATHER_ENABLED = "off";
  await seedSpecies(getDb());
  await getDb().insert(user).values([ana, ben].map((id) => ({ id, name: "Care", email: `${id}@test.local` })));
  [{ id: monstera }] = await getDb().select({ id: plantSpecies.id }).from(plantSpecies).where(eq(plantSpecies.slug, "monstera-deliciosa"));
});
afterAll(() => getDb().delete(user).where(inArray(user.id, [ana, ben])));

const newPlant = async (name: string) => (await createPlant(ana, plantSchema.parse({ nickname: name, speciesId: monstera }), "metric"))!;
const careOf = async (plantId: string, at = now) => (await getPlantCare(ana, plantId, at))!;
const water = async (plantId: string, at = now) => (await careOf(plantId, at)).schedules.find((s) => s.type === "water")!;

describe("care tasks", () => {
  it("creates this plant's tasks once, with watering to check today", async () => {
    const id = await newPlant("Once");
    await careOf(id);
    const care = await careOf(id);
    expect(care.schedules.map((s) => s.type).sort()).toEqual(["clean_leaves", "fertilize", "pest_check", "water"]);
    expect((await water(id)).task!.due).toBe(today);
    expect((await getAgenda(ana, now)).tasks.filter((t) => t.plantId === id && t.type === "water")).toHaveLength(1);
  });

  it("records completion once and schedules the next one", async () => {
    const id = await newPlant("Done");
    const { task, interval } = await water(id);
    expect(await completeTask(ana, task!.id, now)).toBe(true);
    expect(await completeTask(ana, task!.id, now)).toBe(false);
    expect((await water(id)).task!.due).toBe(addDays(today, interval));
    expect((await careOf(id)).history.map((h) => h.outcome)).toEqual(["done"]);
  });

  it("lets nobody else see or act on them", async () => {
    const id = await newPlant("Private");
    const { id: scheduleId, task } = await water(id);
    expect(await getPlantCare(ben, id, now)).toBeNull();
    expect(await completeTask(ben, task!.id, now)).toBe(false);
    expect(await snoozeTask(ben, task!.id, 3, now)).toBe(false);
    expect(await skipTask(ben, task!.id, now)).toBe(false);
    expect(await reportSoil(ben, id, "wet", now)).toBe(false);
    expect(await updateSchedule(ben, scheduleId, { everyDays: 1, enabled: false }, now)).toBe(false);
    expect(await addSchedule(ben, id, { type: "mist", title: null, everyDays: 3 }, now)).toBe(false);
    expect((await getAgenda(ben, now)).tasks).toEqual([]);
  });

  it("can be snoozed and skipped", async () => {
    const id = await newPlant("Later");
    expect(await snoozeTask(ana, (await water(id)).task!.id, 3, now)).toBe(true);
    expect((await water(id)).task!.due).toBe(addDays(today, 3));
    const { task, interval } = await water(id);
    expect(await skipTask(ana, task!.id, now)).toBe(true);
    expect((await water(id)).task!.due).toBe(addDays(today, interval));
    expect((await careOf(id)).history.map((h) => h.outcome)).toEqual(["skipped"]);
  });

  it("learns from soil reports", async () => {
    const id = await newPlant("Soil");
    const before = (await water(id)).interval;
    await reportSoil(ana, id, "wet", now);
    await reportSoil(ana, id, "wet", now);
    expect((await water(id)).interval).toBeGreaterThan(before);
    expect((await water(id)).task!.due).toBe(addDays(today, 2));
    await reportSoil(ana, id, "dry", now);
    expect((await water(id)).task!.due).toBe(today);
  });

  it("records a missed task once, without piling up", async () => {
    const id = await newPlant("Away");
    await careOf(id);
    const when = later(40);
    await careOf(id, when);
    const care = await careOf(id, when);
    expect((await water(id, when)).task!.due).toBe(addDays(today, 40));
    expect(care.history.filter((h) => h.type === "water").map((h) => h.outcome)).toEqual(["missed"]);
  });

  it("respects your own interval, switching off, and custom tasks", async () => {
    const id = await newPlant("Mine");
    const { id: scheduleId, task } = await water(id);
    await updateSchedule(ana, scheduleId, { everyDays: 12, enabled: true }, now);
    await completeTask(ana, task!.id, now);
    expect((await water(id)).task!.due).toBe(addDays(today, 12));
    await updateSchedule(ana, scheduleId, { everyDays: null, enabled: false }, now);
    expect((await water(id)).task).toBeNull();
    expect(await addSchedule(ana, id, { type: "custom", title: "Turn the pot", everyDays: 14 }, now)).toBe(true);
    expect((await careOf(id)).schedules.find((s) => s.type === "custom")).toMatchObject({ title: "Turn the pot", task: { due: addDays(today, 14) } });
  });
});

describe("plant type", () => {
  it("fills the names from the catalogue, and replaces them when the type changes", async () => {
    const [aloe] = await getDb().select().from(plantSpecies).where(eq(plantSpecies.slug, "aloe-vera"));
    const id = await newPlant("Typed");
    expect((await getPlant(ana, id))!.plant).toMatchObject({ scientificName: "Monstera deliciosa", commonName: "Swiss cheese plant" });
    const form = { nickname: "Typed", speciesId: aloe.id, commonName: "Swiss cheese plant", scientificName: "Monstera deliciosa" };
    await updatePlant(ana, id, plantSchema.parse(form), "metric");
    expect((await getPlant(ana, id))!.plant).toMatchObject({ scientificName: "Aloe vera", commonName: "Aloe" });
  });
});
