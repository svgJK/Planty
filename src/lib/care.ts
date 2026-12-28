/* Care rules. Pure functions, so they are easy to test and explain.
   The numbers are horticultural rules of thumb, not measured science:
   the app presents every result as when to CHECK the soil. */

export type DryDown = "keep_moist" | "top_dry" | "half_dry" | "fully_dry";
export type SoilReport = "dry" | "moist" | "wet";

export const BASE_DAYS: Record<DryDown, number> = { keep_moist: 4, top_dry: 7, half_dry: 10, fully_dry: 16 };

export type WateringInput = {
  dryDown?: DryDown | null;
  potDiameterCm?: number | null;
  potMaterial?: string | null;
  soil?: string | null;
  hasDrainage?: boolean | null;
  maturity?: string | null;
  light?: string | null;
  temperatureC?: number | null;
  humidity?: number | null;
  latitude?: number | null;
  /** 1 to 12. */
  month: number;
  adjustment?: number;
};

type Factor = [factor: number, label: string];
const MATERIAL: Record<string, Factor> = {
  terracotta: [0.8, "Terracotta pot"], fabric: [0.8, "Fabric pot"], wood: [0.95, "Wooden pot"],
  plastic: [1.1, "Plastic pot"], metal: [1.05, "Metal pot"],
};
const SOIL: Record<string, Factor> = {
  orchid_bark: [0.7, "Orchid bark drains fast"], succulent: [0.8, "Gritty soil drains fast"], aroid: [0.9, "Chunky soil drains fast"],
  coco_coir: [1.1, "Coir holds water"], peat_based: [1.15, "Peat holds water"], garden: [1.2, "Garden soil holds water"],
};
const LIGHT: Record<string, Factor> = { low: [1.35, "Low light"], medium: [1.1, "Medium light"], direct: [0.75, "Direct sun"] };
const MATURITY: Record<string, Factor> = { seedling: [0.8, "Small roots"], young: [0.9, "Young plant"] };

function season(month: number, latitude: number | null | undefined): Factor | null {
  if (latitude === null || latitude === undefined || Math.abs(latitude) < 23.5) return null;
  const northern = [12, 1, 2].includes(month) ? "winter" : [6, 7, 8].includes(month) ? "summer" : null;
  const here = latitude >= 0 || northern === null ? northern : northern === "winter" ? "summer" : "winter";
  return here === "winter" ? [1.3, "Winter"] : here === "summer" ? [0.9, "Summer"] : null;
}

export function wateringEstimate(input: WateringInput) {
  const factors: Factor[] = [];
  const missing: string[] = [];
  const need = (name: string, value: unknown, factor: () => Factor | null | undefined) => {
    if (value === null || value === undefined) return void missing.push(name);
    const found = factor();
    if (found) factors.push(found);
  };
  if (!input.dryDown) missing.push("species");
  need("pot size", input.potDiameterCm, () => {
    const size = Math.min(1.6, Math.max(0.7, (input.potDiameterCm! / 15) ** 0.35));
    return Math.abs(size - 1) < 0.05 ? null : [size, size > 1 ? "Large pot" : "Small pot"];
  });
  need("pot material", input.potMaterial, () => MATERIAL[input.potMaterial!]);
  need("soil", input.soil, () => SOIL[input.soil!]);
  need("drainage", input.hasDrainage, () => (input.hasDrainage ? null : [1.3, "No drainage holes"]));
  need("light", input.light, () => LIGHT[input.light!]);
  need("temperature", input.temperatureC, () => {
    const t = input.temperatureC!;
    return t >= 30 ? [0.8, "Hot"] : t > 25 ? [0.9, "Warm"] : t < 18 ? [1.2, "Cool"] : null;
  });
  need("humidity", input.humidity, () => (input.humidity! < 35 ? [0.85, "Dry air"] : input.humidity! > 65 ? [1.15, "Humid air"] : null));
  const rest = [input.maturity ? MATURITY[input.maturity] : null, season(input.month, input.latitude)];
  for (const f of rest) if (f) factors.push(f);

  const base = BASE_DAYS[input.dryDown ?? "top_dry"];
  const product = factors.reduce((total, [f]) => total * f, input.adjustment ?? 1);
  return {
    days: Math.min(60, Math.max(1, Math.round(base * product))),
    reasons: factors.map(([f, label]) => ({ label, effect: f < 1 ? ("sooner" as const) : ("later" as const) })),
    missing,
  };
}

/** What a soil report teaches: wet means we asked too early, dry means too late. */
export function learn(adjustment: number, report: SoilReport) {
  const next = adjustment * (report === "wet" ? 1.15 : report === "dry" ? 0.85 : 1);
  return Math.round(Math.min(2, Math.max(0.5, next)) * 1000) / 1000;
}

/** Extra days before an outdoor plant needs checking, after rain. */
export const rainDelay = (placement: "indoor" | "outdoor", weather: { rainMm: number } | null) =>
  placement === "outdoor" && weather && weather.rainMm >= 5 ? 2 : 0;

/** The recurring tasks a plant starts with, besides watering. */
export function taskPlan({ category, placement }: { category?: string | null; placement: "indoor" | "outdoor" }) {
  const plan: { type: "fertilize" | "pest_check" | "clean_leaves"; days: number }[] = [
    { type: "fertilize", days: category === "succulent" ? 60 : 30 },
    { type: "pest_check", days: placement === "outdoor" ? 14 : 30 },
  ];
  if (category === "foliage" || category === "palm") plan.push({ type: "clean_leaves", days: 30 });
  return plan;
}

/* Due dates are calendar days (YYYY-MM-DD) in the person's own time zone. */
export const todayIn = (timeZone: string, now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, days: number) => new Date(utc(day) + days * 86_400_000).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86_400_000);
