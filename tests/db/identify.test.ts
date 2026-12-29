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
import { addIdentifiedPlant, getIdentification, identifyPlant } from "@/server/identify";
import { getPlant } from "@/server/plants";

const ana = randomUUID(), ben = randomUUID();
let uploads: string, photo: Buffer;
const answer = { results: [
  { score: 0.82, species: { scientificNameWithoutAuthor: "Monstera deliciosa", commonNames: ["Swiss cheese plant"] } },
  { score: 0.07, species: { scientificNameWithoutAuthor: "Monstera adansonii", commonNames: [] } },
] };
const replies = (status: number, body: unknown = answer) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));

beforeAll(async () => {
  uploads = await mkdtemp(path.join(os.tmpdir(), "planty-id-"));
  process.env.UPLOAD_DIR = uploads;
  photo = await sharp({ create: { width: 60, height: 60, channels: 3, background: "#2a6b3f" } }).png().toBuffer();
  await getDb().insert(user).values([ana, ben].map((id) => ({ id, name: "Id", email: `${id}@test.local` })));
});
afterAll(async () => {
  await getDb().delete(user).where(inArray(user.id, [ana, ben]));
  await rm(uploads, { recursive: true, force: true });
});

describe("identification", () => {
  it("says it is not set up, and sends nothing, without a key", async () => {
    process.env.PLANTNET_API_KEY = "";
    const fetcher = replies(200);
    expect(await identifyPlant(ana, photo, fetcher)).toEqual({ status: "unavailable" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("sends a JPEG, keeps the ranked answers, and only its owner can read them", async () => {
    process.env.PLANTNET_API_KEY = "test-key";
    const fetcher = replies(200);
    const result = await identifyPlant(ana, photo, fetcher);
    if (result.status !== "ok") throw new Error(result.status);
    const sent = (fetcher.mock.calls[0][1]!.body as FormData).get("images") as File;
    expect(sent.type).toBe("image/jpeg");
    expect((await getIdentification(ana, result.id))!.results.map((r) => r.scientificName)).toEqual(["Monstera deliciosa", "Monstera adansonii"]);
    expect(await getIdentification(ben, result.id)).toBeNull();

    const input = plantSchema.parse({ nickname: "Found", scientificName: "Monstera deliciosa" });
    expect(await addIdentifiedPlant(ben, result.id, input, "metric")).toBeNull();
    const plantId = (await addIdentifiedPlant(ana, result.id, input, "metric"))!;
    expect((await getPlant(ana, plantId))!.photos).toHaveLength(1);
    // The photo is used once; a second plant from the same result gets no photo.
    const second = (await addIdentifiedPlant(ana, result.id, input, "metric"))!;
    expect((await getPlant(ana, second))!.photos).toHaveLength(0);
  });

  it.each([[404, "no_match"], [429, "busy"], [401, "failed"], [500, "failed"]])("reports a %i honestly", async (code, status) => {
    process.env.PLANTNET_API_KEY = "test-key";
    expect((await identifyPlant(ben, photo, replies(code, {}))).status).toBe(status);
  });

  it("limits each person per day, to protect the shared quota", async () => {
    process.env.PLANTNET_API_KEY = "test-key";
    for (let i = 0; i < 20; i++) await identifyPlant(ana, photo, replies(200));
    expect((await identifyPlant(ana, photo, replies(200))).status).toBe("limit");
  });
});
