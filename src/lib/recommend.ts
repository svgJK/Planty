/* Picks catalogue plants for a home. Pet safety is strict; a fact the
   catalogue lacks is reported, never assumed. */
type Light = "low" | "medium" | "bright_indirect" | "direct";
const ORDER: Light[] = ["low", "medium", "bright_indirect", "direct"];

export type Candidate = {
  lightMin: Light | null; lightMax: Light | null; toxicityPets: "toxic" | "non_toxic" | "unknown";
  difficulty: "beginner" | "intermediate" | "expert" | null; dryDown: string | null;
  tempMinC: number | null; matureHeightCm: number | null;
};

export type Wishes = { light?: Light; petSafe?: boolean; beginner?: boolean; lowEffort?: boolean; small?: boolean; coolestC?: number };

export const SMALL_CM = 60;

export function recommend<T extends Candidate>(plants: T[], wishes: Wishes) {
  return plants.flatMap((plant) => {
    const unknown: string[] = [];
    if (wishes.petSafe && plant.toxicityPets !== "non_toxic") return [];
    if (wishes.light) {
      if (!plant.lightMin || !plant.lightMax) unknown.push("light");
      else if (ORDER.indexOf(wishes.light) < ORDER.indexOf(plant.lightMin) || ORDER.indexOf(wishes.light) > ORDER.indexOf(plant.lightMax)) return [];
    }
    if (wishes.beginner && plant.difficulty !== "beginner") return [];
    if (wishes.lowEffort && plant.dryDown !== "half_dry" && plant.dryDown !== "fully_dry") return [];
    if (wishes.small) {
      if (plant.matureHeightCm === null) unknown.push("size");
      else if (plant.matureHeightCm > SMALL_CM) return [];
    }
    if (wishes.coolestC !== undefined) {
      if (plant.tempMinC === null) unknown.push("coolest temperature");
      else if (wishes.coolestC < plant.tempMinC) return [];
    }
    return [{ plant, unknown }];
  }).sort((a, b) => a.unknown.length - b.unknown.length);
}
