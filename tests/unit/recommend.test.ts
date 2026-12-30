import { describe, expect, it } from "vitest";
import guides from "../../data/guides.json";
import { recommend, type Candidate } from "@/lib/recommend";

const plant: Candidate = { lightMin: "low", lightMax: "medium", toxicityPets: "unknown", difficulty: "beginner", dryDown: "fully_dry", tempMinC: 16, matureHeightCm: null };

describe("recommendations", () => {
  it("treats unknown toxicity as not pet safe", () => {
    expect(recommend([plant], { petSafe: true })).toEqual([]);
  });

  it("keeps the light range and coolest temperature", () => {
    expect(recommend([plant], { light: "low", coolestC: 18 })).toHaveLength(1);
    expect(recommend([plant], { light: "direct" })).toEqual([]);
    expect(recommend([plant], { coolestC: 10 })).toEqual([]);
  });

  it("says which facts are missing and ranks complete matches first", () => {
    const sized = { ...plant, matureHeightCm: 40 };
    expect(recommend([plant, sized], { small: true })).toEqual([{ plant: sized, unknown: [] }, { plant, unknown: ["size"] }]);
  });
});

describe("guides", () => {
  it("cover every topic in the brief and cite a source", () => {
    expect(guides.map((g) => g.slug)).toEqual(expect.arrayContaining(
      ["watering", "repotting", "propagation", "pruning-cleaning", "fertilizing", "pests", "soil", "recovery", "seasons"]));
    for (const guide of guides) expect(guide.sources.length, guide.slug).toBeGreaterThan(0);
  });
});
