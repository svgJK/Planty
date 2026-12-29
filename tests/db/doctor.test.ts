import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { inArray } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { plantSchema } from "@/lib/validation";
import { addCheckin, deleteCase, diagnose, getCase, listCases, setResolved, toggleStep } from "@/server/doctor";
import { createPlant } from "@/server/plants";
import { readImage } from "@/server/photos";

const ana = randomUUID(), ben = randomUUID();
let uploads: string, photo: Buffer, plantId: string;
const answer = {
  isPlant: true,
  findings: [{ condition: "Overwatering", confidence: "medium", evidence: "Yellow, soft leaves", causes: "Wet soil", nextSteps: "Check roots", needsExpert: false }],
  steps: [{ instruction: "Let the soil dry", inDays: 3 }],
  prevention: "Check before watering",
  followUpEveryDays: 5,
};
const replies = (data: unknown) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] })));
const input = { plantId: null, signs: ["yellow_leaves" as const], soil: "wet" as const, description: "Lower leaves", photos: [] as Buffer[], useAi: true };

beforeAll(async () => {
  uploads = await mkdtemp(path.join(os.tmpdir(), "planty-doc-"));
  process.env.UPLOAD_DIR = uploads;
  photo = await sharp({ create: { width: 60, height: 60, channels: 3, background: "#2a6b3f" } }).png().toBuffer();
  await getDb().insert(user).values([ana, ben].map((id) => ({ id, name: "Secret Name", email: `${id}@test.local` })));
  plantId = (await createPlant(ana, plantSchema.parse({ nickname: "Grandma's fern", scientificName: "Nephrolepis exaltata" }), "metric"))!;
});
afterAll(async () => {
  await getDb().delete(user).where(inArray(user.id, [ana, ben]));
  await rm(uploads, { recursive: true, force: true });
});

describe("Dr. Planty cases", () => {
  it("saves an AI answer as findings, dated steps and prevention, with private photos", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const fetcher = replies(answer);
    const result = await diagnose(ana, { ...input, plantId, photos: [photo] }, fetcher, new Date("2026-12-29T03:00:00Z"));
    if (result.status !== "ok") throw new Error(result.status);
    const sent = fetcher.mock.calls[0][1]!.body as string;
    expect(sent).toContain("Nephrolepis exaltata");
    expect(sent).not.toMatch(/Grandma|Secret Name|test\.local/);

    const found = (await getCase(ana, result.id))!;
    expect(found.diagnosis).toMatchObject({ provider: "gemini", status: "open", plantId });
    expect(found.findings.map((f) => f.condition)).toEqual(["Overwatering"]);
    expect(found.steps).toMatchObject([{ instruction: "Let the soil dry", dueOn: "2027-01-01", doneAt: null }]);
    expect(await readImage(ana, found.images[0])).not.toBeNull();
    expect(await readImage(ben, found.images[0])).toBeNull();
  });

  it("uses the checklist, and sends nothing, when AI is not asked for", async () => {
    const fetcher = replies(answer);
    const result = await diagnose(ana, { ...input, useAi: false }, fetcher);
    if (result.status !== "ok") throw new Error(result.status);
    expect(fetcher).not.toHaveBeenCalled();
    expect((await getCase(ana, result.id))!.diagnosis.provider).toBe("checklist");
  });

  it("saves nothing when the answer is unusable or not a plant", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const before = (await listCases(ana)).length;
    expect(await diagnose(ana, input, replies({ nonsense: true }))).toEqual({ status: "failed" });
    expect(await diagnose(ana, input, replies({ ...answer, isPlant: false }))).toEqual({ status: "not_a_plant" });
    expect(await diagnose(ana, { ...input, signs: [], useAi: false })).toEqual({ status: "nothing" });
    expect((await listCases(ana)).length).toBe(before);
  });

  it("lets nobody else read, change or diagnose the plant", async () => {
    const [mine] = await listCases(ana);
    const { steps } = (await getCase(ana, mine.id))!;
    expect(await getCase(ben, mine.id)).toBeNull();
    expect(await toggleStep(ben, steps[0].id)).toBe(false);
    expect(await addCheckin(ben, mine.id, "better", null)).toBe(false);
    expect(await deleteCase(ben, mine.id)).toBe(false);
    expect(await diagnose(ben, { ...input, plantId, useAi: false })).toEqual({ status: "no_plant" });
  });

  it("tracks recovery: ticked steps, check-ins, resolved", async () => {
    const [mine] = await listCases(ana);
    const step = (await getCase(ana, mine.id))!.steps[0];
    expect(await toggleStep(ana, step.id)).toBe(true);
    expect(await addCheckin(ana, mine.id, "better", "New leaf")).toBe(true);
    let found = (await getCase(ana, mine.id))!;
    expect(found.steps[0].doneAt).not.toBeNull();
    expect(found.diagnosis.status).toBe("recovering");
    expect(found.checkins).toMatchObject([{ trend: "better", note: "New leaf" }]);
    await addCheckin(ana, mine.id, "worse", null);
    expect((await getCase(ana, mine.id))!.diagnosis.status).toBe("open");
    await setResolved(ana, mine.id, true);
    found = (await getCase(ana, mine.id))!;
    expect(found.diagnosis.status).toBe("resolved");
  });

  it("deletes a case and its photo files", async () => {
    const all = await listCases(ana);
    const withPhoto = all.find((c) => c.plantId === plantId)!;
    const imageId = (await getCase(ana, withPhoto.id))!.images[0];
    expect(await deleteCase(ana, withPhoto.id)).toBe(true);
    expect(await readImage(ana, imageId)).toBeNull();
  });
});
