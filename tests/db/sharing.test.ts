import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/db";
import { invitations, taskCompletions, user } from "@/db/schema";
import { collectionSchema, plantSchema } from "@/lib/validation";
import { getPlantRole } from "@/server/access";
import { completeTask, getAgenda } from "@/server/care";
import { addToCollection, createCollection, deleteCollection, removeFromCollection } from "@/server/collections";
import { remind } from "@/server/notify";
import { createPlant } from "@/server/plants";
import { acceptInvitation, assignTask, findInvitation, invite, listSharing, removeMember, revokeInvitation, setRole, sharedPlants } from "@/server/sharing";

const ana = randomUUID(), ben = randomUUID(), cat = randomUUID();
const email = (id: string) => `${id}@test.local`;
let fern: string, aloe: string, herbs: string;

beforeAll(async () => {
  process.env.WEATHER_ENABLED = "off";
  await getDb().insert(user).values([ana, ben, cat].map((id) => ({ id, name: `N${id.slice(0, 4)}`, email: email(id) })));
  fern = (await createPlant(ana, plantSchema.parse({ nickname: "Fern" }), "metric"))!;
  aloe = (await createPlant(ana, plantSchema.parse({ nickname: "Aloe" }), "metric"))!;
  herbs = await createCollection(ana, collectionSchema.parse({ name: "Herbs" }));
  await addToCollection(ana, herbs, fern);
});
afterAll(async () => { await getDb().delete(user).where(inArray(user.id, [ana, ben, cat])); });

const sent = async (to: string, role: "viewer" | "caretaker" | "editor", what = herbs, now?: Date) => {
  const result = await invite(ana, { email: to, role, collectionId: what }, now);
  if (result.status !== "ok") throw new Error(result.status);
  return result.token;
};

describe("care share", () => {
  it("only lets the invited address join, once, before it expires or is withdrawn", async () => {
    const token = await sent(email(ben).toUpperCase(), "caretaker");
    const [row] = await getDb().select().from(invitations).where(eq(invitations.collectionId, herbs));
    expect(row.tokenHash).not.toContain(token);
    expect(await getPlantRole(ben, fern)).toBeNull();
    expect(await acceptInvitation(cat, email(cat), token)).toBe("wrong_email");
    expect(await findInvitation(token, new Date(Date.now() + 8 * 86_400_000))).toBeNull();
    expect(await acceptInvitation(ben, email(ben), token)).toBe("ok");
    expect(await acceptInvitation(ben, email(ben), token)).toBe("invalid");
    expect([await getPlantRole(ben, fern), await getPlantRole(ben, aloe)]).toEqual(["caretaker", null]);

    const withdrawn = await sent(email(cat), "viewer");
    expect(await revokeInvitation(ben, (await listSharing(ana)).invitations[0].id)).toBe(false);
    expect(await revokeInvitation(ana, (await listSharing(ana)).invitations[0].id)).toBe(true);
    expect(await findInvitation(withdrawn)).toBeNull();
  });

  it("refuses inviting yourself, a member, or to someone else's collection", async () => {
    expect((await invite(ana, { email: email(ana), role: "editor", collectionId: herbs })).status).toBe("self");
    expect((await invite(ana, { email: email(ben), role: "editor", collectionId: herbs })).status).toBe("already_member");
    expect((await invite(cat, { email: email(ben), role: "editor", collectionId: herbs })).status).toBe("not_found");
  });

  it("shows shared work to the carer, records who did it and keeps the assignment", async () => {
    expect((await sharedPlants(ben)).map((p) => [p.nickname, p.role])).toEqual([["Fern", "caretaker"]]);
    const water = (await getAgenda(ben)).tasks.find((t) => t.plantId === fern && t.type === "water")!;
    expect(water.canDo).toBe(true);
    expect(water.sharedBy).not.toBeNull();
    expect((await getAgenda(ben)).tasks.some((t) => t.plantId === aloe)).toBe(false);

    expect(await assignTask(ben, water.id, ben)).toBe(false); // caretakers cannot hand out work
    expect(await assignTask(ana, water.id, cat)).toBe(false); // cat cannot care for it
    expect(await assignTask(ana, water.id, ben)).toBe(true);
    const due = await getAgenda(ana);
    expect(due.tasks.find((t) => t.id === water.id)?.assigneeId).toBe(ben);
    // Someone else's task does not nag the owner; it does remind the person it is for.
    const noon = new Date(Date.now() + 1000);
    await getDb().execute(`insert into user_preferences (user_id, reminder_hour) values ('${ana}', 0), ('${ben}', 0) on conflict (user_id) do update set reminder_hour = 0`);
    await remind(ana, noon);
    await remind(ben, noon);
    const { listNotifications } = await import("@/server/notify");
    expect((await listNotifications(ana)).some((n) => n.taskId === water.id)).toBe(false);
    expect((await listNotifications(ben)).some((n) => n.taskId === water.id)).toBe(true);

    expect(await completeTask(ben, water.id)).toBe(true);
    const [done] = await getDb().select().from(taskCompletions).where(eq(taskCompletions.taskId, water.id));
    expect(done.completedBy).toBe(ben);
    expect((await getAgenda(ben)).tasks.find((t) => t.plantId === fern && t.type === "water")?.assigneeId).toBe(ben);
  });

  it("changes a role and takes access and assignments away", async () => {
    expect(await setRole(ben, herbs, ben, "editor")).toBe(false);
    expect(await setRole(ana, herbs, ben, "viewer")).toBe(true);
    const water = (await getAgenda(ben)).tasks.find((t) => t.plantId === fern && t.type === "water")!;
    expect(water.canDo).toBe(false);
    expect(await completeTask(ben, water.id)).toBe(false);
    expect(await removeMember(ana, herbs, ben)).toBe(true);
    expect(await getPlantRole(ben, fern)).toBeNull();
    expect((await getAgenda(ana)).tasks.find((t) => t.id === water.id)?.assigneeId).toBeNull();
  });

  it("never leaves a task assigned to someone who can no longer do it", async () => {
    const id = await createCollection(ana, collectionSchema.parse({ name: "Temp" }));
    await addToCollection(ana, id, aloe);
    expect(await acceptInvitation(ben, email(ben), await sent(email(ben), "caretaker", id))).toBe("ok");
    const task = (await getAgenda(ana)).tasks.find((t) => t.plantId === aloe)!;
    const assignee = async () => (await getAgenda(ana)).tasks.find((t) => t.id === task.id)?.assigneeId;
    const breaks = [
      () => setRole(ana, id, ben, "viewer"),
      () => removeFromCollection(ana, id, aloe),
      () => deleteCollection(ana, id),
    ];
    for (const change of breaks) {
      await setRole(ana, id, ben, "caretaker");
      await addToCollection(ana, id, aloe);
      expect(await assignTask(ana, task.id, ben)).toBe(true);
      await change();
      expect(await assignee()).toBeNull();
    }
  });

  it("can share every plant, including later ones", async () => {
    const token = await sent(email(cat), "editor", "all");
    expect(await acceptInvitation(cat, email(cat), token)).toBe("ok");
    const later = (await createPlant(ana, plantSchema.parse({ nickname: "Later" }), "metric"))!;
    expect(await getPlantRole(cat, later)).toBe("editor");
  });
});
