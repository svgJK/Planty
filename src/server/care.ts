import { and, desc, eq, inArray, ne, or, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { careSchedules, careTasks, locations, plants, plantSpecies, soilObservations, taskCompletions, user } from "@/db/schema";
import { addDays, daysBetween, learn, rainDelay, taskPlan, todayIn, wateringEstimate, type SoilReport } from "@/lib/care";
import { isUuid } from "@/lib/ids";
import { can, getPlantRole, sharedPlants } from "./access";
import { getPreferences } from "./preferences";
import { getWeather } from "./weather";

export type TaskKind = (typeof careTasks.$inferSelect)["type"];
type Schedule = typeof careSchedules.$inferSelect;
type Task = typeof careTasks.$inferSelect;

export const TASK_TITLES: Record<Exclude<TaskKind, "custom">, string> = {
  water: "Check the soil", fertilize: "Feed", mist: "Mist", prune: "Prune", repot: "Check roots and pot",
  clean_leaves: "Wipe the leaves", soil_check: "Check the soil", pest_check: "Check for pests",
};
const titleOf = (s: Pick<Schedule, "type" | "customTitle">) => (s.type === "custom" ? s.customTitle! : TASK_TITLES[s.type]);
const intervalOf = (s: Schedule) => s.manualIntervalDays ?? s.computedIntervalDays ?? 7;
const dueOf = (t: Task) => t.snoozedUntil ?? t.dueOn;

async function contextFor(ownerId: string, now: Date) {
  const preferences = await getPreferences(ownerId);
  const today = todayIn(preferences.timezone, now);
  const weather = await getWeather(preferences.latitude, preferences.longitude);
  return { preferences, today, weather };
}

const plantRows = (where: SQL) => getDb().select({ plant: plants, room: locations, species: plantSpecies }).from(plants)
  .leftJoin(locations, eq(locations.id, plants.locationId))
  .leftJoin(plantSpecies, eq(plantSpecies.id, plants.speciesId))
  .where(where);
type PlantRow = Awaited<ReturnType<typeof plantRows>>[number];

/** Outdoor plants use the weather; indoor plants only what was recorded for their room. */
function estimateFor({ plant, room, species }: PlantRow, context: Awaited<ReturnType<typeof contextFor>>, adjustment: number) {
  const outdoor = room?.placement === "outdoor";
  return wateringEstimate({
    dryDown: species?.dryDown,
    potDiameterCm: plant.potDiameterCm, potMaterial: plant.potMaterial, soil: plant.soil ?? species?.soil,
    hasDrainage: plant.hasDrainage, maturity: plant.maturity, light: room?.light,
    temperatureC: (outdoor ? context.weather?.temperatureC : null) ?? room?.temperatureC,
    humidity: (outdoor ? context.weather?.humidity : null) ?? room?.humidity,
    latitude: context.preferences.latitude,
    month: Number(context.today.slice(5, 7)),
    adjustment,
  });
}

const newTask = (s: Schedule, dueOn: string, assigneeId: string | null = null) => getDb().insert(careTasks)
  .values({ scheduleId: s.id, plantId: s.plantId, type: s.type, title: titleOf(s), dueOn, assigneeId }).onConflictDoNothing();

/** Brings one plant's schedules and tasks up to date. Safe to run any number of times. */
async function syncPlant(row: PlantRow, context: Awaited<ReturnType<typeof contextFor>>) {
  const db = getDb();
  const { today } = context;
  const placement = row.room?.placement ?? "indoor";
  let schedules = await db.select().from(careSchedules).where(eq(careSchedules.plantId, row.plant.id));

  const wanted = [
    { type: "water" as const, days: estimateFor(row, context, 1).days, first: today },
    ...taskPlan({ category: row.species?.category, placement }).map((t) => ({ ...t, first: addDays(today, t.days) })),
  ].filter((w) => !schedules.some((s) => s.type === w.type));
  for (const w of wanted) {
    const [created] = await db.insert(careSchedules)
      .values({ plantId: row.plant.id, type: w.type, computedIntervalDays: w.days, nextDueOn: w.first }).onConflictDoNothing().returning();
    if (created) await newTask(created, w.first);
  }
  if (wanted.length) schedules = await db.select().from(careSchedules).where(eq(careSchedules.plantId, row.plant.id));

  const pending = await db.select().from(careTasks).where(and(eq(careTasks.plantId, row.plant.id), eq(careTasks.status, "pending")));
  for (const schedule of schedules) {
    if (schedule.type === "water") {
      const computed = estimateFor(row, context, schedule.adjustment).days;
      if (computed !== schedule.computedIntervalDays) {
        await db.update(careSchedules).set({ computedIntervalDays: computed }).where(eq(careSchedules.id, schedule.id));
        schedule.computedIntervalDays = computed;
      }
    }
    if (!schedule.enabled) continue;
    const task = pending.find((t) => t.scheduleId === schedule.id);
    if (!task) {
      await newTask(schedule, schedule.nextDueOn);
      continue;
    }
    // A whole cycle late: note it as missed and ask again today, rather than piling up.
    if (daysBetween(dueOf(task), today) >= intervalOf(schedule)) {
      const missed = await db.update(careTasks).set({ status: "missed" })
        .where(and(eq(careTasks.id, task.id), eq(careTasks.status, "pending"))).returning({ id: careTasks.id });
      if (missed.length) await newTask(schedule, today, task.assigneeId);
      continue;
    }
    const delay = schedule.type === "water" ? rainDelay(placement, context.weather) : 0;
    if (delay && dueOf(task) <= today) await db.update(careTasks).set({ snoozedUntil: addDays(today, delay) }).where(eq(careTasks.id, task.id));
  }
}

async function syncOwned(userId: string, now: Date) {
  const context = await contextFor(userId, now);
  for (const row of await plantRows(eq(plants.ownerId, userId))) await syncPlant(row, context);
  return context;
}

/** Brings plants other people shared up to date, each on its owner's settings. */
async function syncShared(shared: Awaited<ReturnType<typeof sharedPlants>>, now: Date) {
  for (const ownerId of new Set(shared.map((p) => p.ownerId))) {
    const context = await contextFor(ownerId, now);
    const ids = shared.filter((p) => p.ownerId === ownerId).map((p) => p.id);
    for (const row of await plantRows(inArray(plants.id, ids))) await syncPlant(row, context);
  }
}

/** Everything waiting on the user's own plants and those shared with them, earliest first. */
export async function getAgenda(userId: string, now = new Date()) {
  const { today, weather } = await syncOwned(userId, now);
  const shared = await sharedPlants(userId);
  await syncShared(shared, now);
  const theirs = new Map(shared.map((p) => [p.id, p]));
  const mine = eq(plants.ownerId, userId);
  const rows = await getDb().select({ task: careTasks, nickname: plants.nickname, assignee: user.name }).from(careTasks)
    .innerJoin(plants, eq(plants.id, careTasks.plantId))
    .leftJoin(user, eq(user.id, careTasks.assigneeId))
    .where(and(shared.length ? or(mine, inArray(plants.id, [...theirs.keys()])) : mine, eq(careTasks.status, "pending")));
  const tasks = rows.map(({ task, nickname, assignee }) => {
    const share = theirs.get(task.plantId);
    return {
      id: task.id, type: task.type, title: task.title, plantId: task.plantId, nickname,
      due: dueOf(task), daysLate: Math.max(0, daysBetween(dueOf(task), today)),
      sharedBy: share?.ownerName ?? null, canDo: share ? can(share.role, "care") : true,
      assigneeId: task.assigneeId, assignee,
    };
  }).sort((a, b) => a.due.localeCompare(b.due) || a.nickname.localeCompare(b.nickname));
  return { today, weather, tasks };
}
export type AgendaTask = Awaited<ReturnType<typeof getAgenda>>["tasks"][number];

/** A plant's care: how the watering estimate was reached, its schedules and its history. */
export async function getPlantCare(userId: string, plantId: string, now = new Date()) {
  const role = await getPlantRole(userId, plantId);
  if (!role) return null;
  const db = getDb();
  const [row] = await plantRows(eq(plants.id, plantId));
  if (!row) return null;
  const context = await contextFor(row.plant.ownerId, now);
  await syncPlant(row, context);

  const schedules = await db.select().from(careSchedules).where(eq(careSchedules.plantId, plantId)).orderBy(careSchedules.type);
  const tasks = await db.select().from(careTasks).where(and(eq(careTasks.plantId, plantId), ne(careTasks.status, "done")))
    .orderBy(desc(careTasks.dueOn)).limit(100);
  const done = await db.select().from(taskCompletions).where(eq(taskCompletions.plantId, plantId))
    .orderBy(desc(taskCompletions.completedAt)).limit(15);
  const water = schedules.find((s) => s.type === "water");
  const history = [
    ...done.map((c) => ({ id: c.id, type: c.type, outcome: "done" as const, day: todayIn(context.preferences.timezone, c.completedAt) })),
    ...tasks.filter((t) => t.status !== "pending").map((t) => ({ id: t.id, type: t.type, outcome: t.status as "skipped" | "missed", day: dueOf(t) })),
  ].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 15);

  return {
    role,
    today: context.today,
    species: row.species,
    estimate: estimateFor(row, context, water?.adjustment ?? 1),
    schedules: schedules.map((s) => {
      const task = s.enabled ? tasks.find((t) => t.scheduleId === s.id && t.status === "pending") : undefined;
      return {
        id: s.id, type: s.type, title: titleOf(s), interval: intervalOf(s), manual: s.manualIntervalDays, enabled: s.enabled,
        task: task ? { id: task.id, due: dueOf(task), assigneeId: task.assigneeId } : null,
      };
    }),
    history,
  };
}

/** The pending task and its schedule, only if this user may look after the plant. */
async function pendingTask(userId: string, taskId: string) {
  if (!isUuid(taskId)) return null;
  const [row] = await getDb().select({ task: careTasks, schedule: careSchedules, ownerId: plants.ownerId }).from(careTasks)
    .innerJoin(careSchedules, eq(careSchedules.id, careTasks.scheduleId))
    .innerJoin(plants, eq(plants.id, careTasks.plantId))
    .where(and(eq(careTasks.id, taskId), eq(careTasks.status, "pending")));
  return row && can(await getPlantRole(userId, row.task.plantId), "care") ? row : null;
}

async function finish(userId: string, taskId: string, outcome: "done" | "skipped", now: Date) {
  const found = await pendingTask(userId, taskId);
  if (!found) return false;
  const { task, schedule, ownerId } = found;
  const today = todayIn((await getPreferences(ownerId)).timezone, now);
  const next = addDays(today, intervalOf(schedule));
  return getDb().transaction(async (tx) => {
    // Only one of two simultaneous clicks gets the row.
    const claimed = await tx.update(careTasks).set({ status: outcome })
      .where(and(eq(careTasks.id, task.id), eq(careTasks.status, "pending"))).returning({ id: careTasks.id });
    if (!claimed.length) return false;
    if (outcome === "done") await tx.insert(taskCompletions).values({ taskId: task.id, plantId: task.plantId, type: task.type, completedBy: userId, completedAt: now });
    await tx.update(careSchedules).set({ nextDueOn: next }).where(eq(careSchedules.id, schedule.id));
    await tx.insert(careTasks).values({ scheduleId: schedule.id, plantId: task.plantId, type: task.type, title: titleOf(schedule), dueOn: next, assigneeId: task.assigneeId });
    return true;
  });
}
export const completeTask = (userId: string, taskId: string, now = new Date()) => finish(userId, taskId, "done", now);
export const skipTask = (userId: string, taskId: string, now = new Date()) => finish(userId, taskId, "skipped", now);

export async function snoozeTask(userId: string, taskId: string, days: number, now = new Date()) {
  if (!Number.isInteger(days) || days < 1 || days > 30) return false;
  const found = await pendingTask(userId, taskId);
  if (!found) return false;
  const today = todayIn((await getPreferences(found.ownerId)).timezone, now);
  await getDb().update(careTasks).set({ snoozedUntil: addDays(today, days) }).where(eq(careTasks.id, taskId));
  return true;
}

export async function reportSoil(userId: string, plantId: string, condition: SoilReport, now = new Date()) {
  if (!can(await getPlantRole(userId, plantId), "care")) return false;
  const care = await getPlantCare(userId, plantId, now);
  const water = care?.schedules.find((s) => s.type === "water");
  if (!care || !water) return false;
  const db = getDb();
  await db.insert(soilObservations).values({ plantId, observedBy: userId, condition, observedAt: now });
  const [schedule] = await db.select().from(careSchedules).where(eq(careSchedules.id, water.id));
  await db.update(careSchedules).set({ adjustment: learn(schedule.adjustment, condition) }).where(eq(careSchedules.id, water.id));
  if (water.task) {
    const move = condition === "dry" ? { dueOn: care.today, snoozedUntil: null } : { snoozedUntil: addDays(care.today, condition === "wet" ? 2 : 1) };
    await db.update(careTasks).set(move).where(eq(careTasks.id, water.task.id));
  }
  await getPlantCare(userId, plantId, now); // Recomputes the interval with the new correction.
  return true;
}

export async function addSchedule(
  userId: string, plantId: string, input: { type: TaskKind; title: string | null; everyDays: number }, now = new Date(),
) {
  if (!can(await getPlantRole(userId, plantId), "edit")) return false;
  const [plant] = await getDb().select({ ownerId: plants.ownerId }).from(plants).where(eq(plants.id, plantId));
  const first = addDays(todayIn((await getPreferences(plant.ownerId)).timezone, now), input.everyDays);
  const [created] = await getDb().insert(careSchedules).values({
    plantId, type: input.type, customTitle: input.type === "custom" ? input.title : null, manualIntervalDays: input.everyDays, nextDueOn: first,
  }).onConflictDoNothing().returning();
  if (created) await newTask(created, first);
  return Boolean(created);
}

/** `everyDays: null` goes back to Planty's own suggestion. */
export async function updateSchedule(userId: string, scheduleId: string, input: { everyDays: number | null; enabled: boolean }, now = new Date()) {
  if (!isUuid(scheduleId)) return false;
  const db = getDb();
  const [schedule] = await db.select().from(careSchedules).where(eq(careSchedules.id, scheduleId));
  if (!schedule || !can(await getPlantRole(userId, schedule.plantId), "edit")) return false;
  await db.update(careSchedules).set({ manualIntervalDays: input.everyDays, enabled: input.enabled }).where(eq(careSchedules.id, scheduleId));
  if (!input.enabled) {
    await db.delete(careTasks).where(and(inArray(careTasks.scheduleId, [scheduleId]), eq(careTasks.status, "pending")));
  } else if (!schedule.enabled) {
    const [plant] = await db.select({ ownerId: plants.ownerId }).from(plants).where(eq(plants.id, schedule.plantId));
    const today = todayIn((await getPreferences(plant.ownerId)).timezone, now);
    await newTask(schedule, today);
  }
  return true;
}
