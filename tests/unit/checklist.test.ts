import { describe, expect, it } from "vitest";
import { checklist } from "@/lib/checklist";
import { diagnosisSchema } from "@/lib/diagnosis";

describe("symptom checklist (not AI)", () => {
  it("reads yellow leaves differently in wet and in dry soil", () => {
    expect(checklist(["yellow_leaves"], "wet")!.findings[0].condition).toBe("Too much water");
    expect(checklist(["yellow_leaves"], "dry")!.findings[0].condition).toBe("Not enough water");
  });

  it("flags possible root rot for an expert, and ranks it first", () => {
    const result = checklist(["soft_stem", "yellow_leaves"], "wet")!;
    expect(result.findings[0]).toMatchObject({ condition: "Root or stem rot", needsExpert: true });
  });

  it("never claims high confidence, and gives no more than three causes", () => {
    const result = checklist(["yellow_leaves", "brown_tips", "webbing", "cottony", "leggy", "scorched"], "dry")!;
    expect(result.findings).toHaveLength(3);
    expect(result.findings.map((f) => f.confidence)).not.toContain("high");
    expect(diagnosisSchema.parse(result)).toEqual(result);
  });

  it("says nothing when no sign was ticked", () => {
    expect(checklist([], "wet")).toBeNull();
  });
});
