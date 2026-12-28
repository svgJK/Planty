import { describe, expect, it } from "vitest";
import { addDays, daysBetween, learn, rainDelay, taskPlan, todayIn, wateringEstimate } from "@/lib/care";

const base = { dryDown: "top_dry" as const, month: 4, latitude: -6 };
const days = (extra: object = {}) => wateringEstimate({ ...base, ...extra }).days;

describe("watering estimate", () => {
  it("starts from how dry the plant likes to get", () => {
    expect(days({ dryDown: "keep_moist" })).toBeLessThan(days({ dryDown: "top_dry" }));
    expect(days({ dryDown: "top_dry" })).toBeLessThan(days({ dryDown: "fully_dry" }));
  });

  it("waits longer for a big pot and less for a small one", () => {
    expect(days({ potDiameterCm: 35 })).toBeGreaterThan(days({ potDiameterCm: 15 }));
    expect(days({ potDiameterCm: 7 })).toBeLessThan(days({ potDiameterCm: 15 }));
  });

  it.each([
    ["terracotta", { potMaterial: "terracotta" }],
    ["direct sun", { light: "direct" }],
    ["heat", { temperatureC: 33 }],
    ["dry air", { humidity: 25 }],
    ["orchid bark", { soil: "orchid_bark" }],
    ["a seedling", { maturity: "seedling" }],
  ])("checks sooner with %s", (_name, extra) => expect(days(extra)).toBeLessThan(days()));

  it.each([
    ["no drainage", { hasDrainage: false }],
    ["low light", { light: "low" }],
    ["cold", { temperatureC: 14 }],
    ["humid air", { humidity: 80 }],
    ["a plastic pot", { potMaterial: "plastic" }],
  ])("waits longer with %s", (_name, extra) => expect(days(extra)).toBeGreaterThan(days()));

  it("slows down in winter, in the right hemisphere, and not in the tropics", () => {
    expect(days({ month: 1, latitude: 52 })).toBeGreaterThan(days({ month: 7, latitude: 52 }));
    expect(days({ month: 7, latitude: -34 })).toBeGreaterThan(days({ month: 1, latitude: -34 }));
    expect(days({ month: 1, latitude: -6 })).toBe(days({ month: 7, latitude: -6 }));
  });

  it("names what changed the answer and what it did not know", () => {
    const result = wateringEstimate({ ...base, potMaterial: "terracotta", light: "low" });
    expect(result.reasons).toEqual(expect.arrayContaining([
      { label: "Terracotta pot", effect: "sooner" },
      { label: "Low light", effect: "later" },
    ]));
    expect(result.missing).toEqual(expect.arrayContaining(["pot size", "drainage"]));
    expect(wateringEstimate({ month: 4 }).missing).toContain("species");
  });

  it("applies the personal correction and stays within 1 to 60 days", () => {
    expect(days({ adjustment: 1.5 })).toBeGreaterThan(days());
    expect(days({ dryDown: "keep_moist", potDiameterCm: 4, light: "direct", temperatureC: 38, adjustment: 0.5 })).toBeGreaterThanOrEqual(1);
    expect(days({ dryDown: "fully_dry", potDiameterCm: 400, light: "low", temperatureC: 2, hasDrainage: false, adjustment: 2 })).toBeLessThanOrEqual(60);
  });
});

describe("learning from the person", () => {
  it("waits longer after wet soil, shorter after dry soil, within limits", () => {
    expect(learn(1, "wet")).toBeGreaterThan(1);
    expect(learn(1, "dry")).toBeLessThan(1);
    expect(learn(1, "moist")).toBe(1);
    expect(learn(2, "wet")).toBe(2);
    expect(learn(0.5, "dry")).toBe(0.5);
  });
});

describe("weather", () => {
  it("delays watering only for real rain on an outdoor plant", () => {
    expect(rainDelay("outdoor", { rainMm: 12 })).toBeGreaterThan(0);
    expect(rainDelay("outdoor", { rainMm: 1 })).toBe(0);
    expect(rainDelay("indoor", { rainMm: 30 })).toBe(0);
    expect(rainDelay("outdoor", null)).toBe(0);
  });
});

describe("which tasks a plant gets", () => {
  const types = (input: Parameters<typeof taskPlan>[0]) => taskPlan(input).map((t) => t.type);
  it("varies with the plant and where it lives", () => {
    expect(types({ category: "foliage", placement: "indoor" })).toEqual(["fertilize", "pest_check", "clean_leaves"]);
    expect(types({ category: "succulent", placement: "indoor" })).toEqual(["fertilize", "pest_check"]);
    const interval = (category: string) => taskPlan({ category, placement: "indoor" }).find((t) => t.type === "fertilize")!.days;
    expect(interval("succulent")).toBeGreaterThan(interval("foliage"));
    expect(taskPlan({ placement: "outdoor" }).find((t) => t.type === "pest_check")!.days)
      .toBeLessThan(taskPlan({ placement: "indoor" }).find((t) => t.type === "pest_check")!.days);
  });
});

describe("calendar days", () => {
  it("uses the person's time zone and survives month ends", () => {
    const moment = new Date("2026-12-31T20:00:00Z");
    expect(todayIn("Asia/Jakarta", moment)).toBe("2027-01-01");
    expect(todayIn("America/New_York", moment)).toBe("2026-12-31");
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
  });
});
