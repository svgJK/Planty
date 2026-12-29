import { describe, expect, it } from "vitest";
import { diagnosisJsonSchema, diagnosisSchema } from "@/lib/diagnosis";
import { askGemini } from "@/server/gemini";

const note = (title: string, message: string) => process.stdout.write(`\n::notice title=${title}::${message}\n`);

describe("real Gemini", () => {
  it.skipIf(!process.env.GEMINI_API_KEY)("returns a diagnosis in the shape we read", async () => {
    const answer = await askGemini({
      system: "You help diagnose houseplant problems. Answer only with the requested JSON.",
      text: "My pothos has several yellow, soft lower leaves. The soil has stayed wet for a week.",
      images: [],
      schema: diagnosisJsonSchema,
    });
    expect(answer.status, `Gemini HTTP ${"httpStatus" in answer ? answer.httpStatus : "none"}`).toBe("ok");
    if (answer.status !== "ok") return;
    const diagnosis = diagnosisSchema.parse(answer.data);
    expect(diagnosis.findings.length).toBeGreaterThan(0);
    note("Gemini", `ok: ${diagnosis.findings[0].condition} (${diagnosis.findings[0].confidence})`);
  });

  it("says whether the Gemini key reached this run", () => {
    note("Gemini key", process.env.GEMINI_API_KEY ? "present" : "MISSING: add the GEMINI_API_KEY repository secret");
  });
});
