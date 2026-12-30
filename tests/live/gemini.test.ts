import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { diagnosisJsonSchema, diagnosisSchema } from "@/lib/diagnosis";
import { askGemini } from "@/server/gemini";

const note = (title: string, message: string) => process.stdout.write(`\n::notice title=${title}::${message}\n`);

describe("real Gemini", () => {
  it.skipIf(!process.env.GEMINI_API_KEY)("reads a photo and returns a diagnosis in the shape we read", async () => {
    const agent = { "User-Agent": "Planty-CI/1.0 (https://github.com/svgJK/Planty)" };
    const summary = await fetch("https://en.wikipedia.org/api/rest_v1/page/summary/Monstera_deliciosa", { headers: agent });
    const source = ((await summary.json()) as { thumbnail: { source: string } }).thumbnail.source;
    const photo = await sharp(Buffer.from(await (await fetch(source, { headers: agent })).arrayBuffer())).jpeg().toBuffer();
    const started = Date.now();
    const answer = await askGemini({
      system: "You help diagnose houseplant problems. Answer only with the requested JSON.",
      text: "This is my plant in the photo. Several lower leaves are yellow and soft. The soil has stayed wet for a week.",
      images: [photo],
      schema: diagnosisJsonSchema,
    });
    expect(answer.status, `Gemini HTTP ${"httpStatus" in answer ? answer.httpStatus : "none"}`).toBe("ok");
    if (answer.status !== "ok") return;
    const diagnosis = diagnosisSchema.parse(answer.data);
    expect(diagnosis.findings.length).toBeGreaterThan(0);
    note("Gemini", `ok, with a photo: ${diagnosis.findings[0].condition} (${diagnosis.findings[0].confidence}) in ${Math.round((Date.now() - started) / 1000)}s`);
  }, 150_000); // Longer than both models' own time limits together.

  it("says whether the Gemini key reached this run", () => {
    note("Gemini key", process.env.GEMINI_API_KEY ? "present" : "MISSING: add the GEMINI_API_KEY repository secret");
  });
});
