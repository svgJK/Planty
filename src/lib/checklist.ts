/* Dr. Planty without AI: fixed rules from visible signs. Common houseplant
   advice, not a diagnosis, so confidence is never "high". */
import type { Diagnosis } from "./diagnosis";

export const SIGNS = {
  yellow_leaves: "Yellow leaves",
  brown_tips: "Brown, crispy tips or edges",
  drooping: "Drooping or wilting",
  soft_stem: "Soft, dark or smelly stem or roots",
  leaf_spots: "Spots on the leaves",
  white_powder: "White powdery coating",
  webbing: "Fine webbing or tiny pale dots",
  cottony: "White cottony clumps",
  sticky_bumps: "Sticky leaves or small brown bumps",
  small_flies: "Small flies around the soil",
  leggy: "Long, thin, pale growth",
  scorched: "Bleached or scorched patches",
} as const;

export type Sign = keyof typeof SIGNS;
export type Soil = "dry" | "moist" | "wet" | null;

type Rule = {
  condition: string; signs: Sign[]; soil?: Soil; causes: string; nextSteps: string; prevention: string;
  steps: [instruction: string, inDays: number][]; needsExpert?: boolean; weight?: number;
};

const isolate: [string, number] = ["Move the plant away from your other plants.", 0];

const RULES: Rule[] = [
  { condition: "Root or stem rot", signs: ["soft_stem"], weight: 3, needsExpert: true,
    causes: "Roots that stay wet lose air and begin to decay.",
    nextSteps: "Look at the roots. Healthy ones are firm and pale; rotten ones are dark and mushy.",
    steps: [["Take the plant out of the pot and cut off soft, dark parts with a clean blade.", 0], ["Repot into fresh, free-draining mix in a pot with drainage holes.", 0], ["Water only once the mix has begun to dry.", 7]],
    prevention: "Use a pot with drainage holes and check the soil before watering." },
  { condition: "Too much water", signs: ["yellow_leaves", "drooping", "small_flies"], soil: "wet",
    causes: "Watering again before the soil has dried enough, or poor drainage.",
    nextSteps: "Feel the soil a few centimetres down and check that water can leave the pot.",
    steps: [["Stop watering and empty any saucer.", 0], ["Check the soil. Water only when the top has dried.", 5]],
    prevention: "Water by how the soil feels, not by the calendar." },
  { condition: "Not enough water", signs: ["yellow_leaves", "drooping", "brown_tips"], soil: "dry",
    causes: "The root ball has dried out for too long.",
    nextSteps: "Lift the pot. A very light pot and soil pulling from the sides mean it is dry.",
    steps: [["Water slowly until it drains from the bottom, then empty the saucer.", 0], ["Check the soil again.", 4]],
    prevention: "Check the soil more often in warm, bright weather." },
  { condition: "Dry air or salt build-up", signs: ["brown_tips"],
    causes: "Low humidity, or minerals from tap water and feeding.",
    nextSteps: "Look for a white crust on the soil and note whether a heater or air conditioner blows on the plant.",
    steps: [["Move the plant away from heaters and air conditioners.", 0], ["Water thoroughly so extra salts drain out.", 7]],
    prevention: "Feed lightly and keep humidity steady." },
  { condition: "Spider mites", signs: ["webbing"], weight: 2,
    causes: "Tiny sap feeders that thrive in warm, dry air.",
    nextSteps: "Hold white paper under a leaf and tap. Moving specks are mites.",
    steps: [isolate, ["Rinse both sides of the leaves with water.", 0], ["Check again and rinse; repeat weekly until clear.", 7]],
    prevention: "Look under the leaves every few weeks." },
  { condition: "Mealybugs", signs: ["cottony"], weight: 2,
    causes: "Sap-feeding insects that hide in leaf joints.",
    nextSteps: "Check leaf joints and the undersides of leaves.",
    steps: [isolate, ["Wipe off each clump with a cotton swab dipped in rubbing alcohol; try one leaf first.", 0], ["Check the joints again and repeat.", 7]],
    prevention: "Inspect new plants before they join the others." },
  { condition: "Scale or other sap-feeding insects", signs: ["sticky_bumps"], weight: 2,
    causes: "Insects feeding on sap leave a sticky residue.",
    nextSteps: "Try lifting a bump with a fingernail. Scale comes away.",
    steps: [isolate, ["Wipe leaves and stems with a damp cloth and remove the bumps.", 0], ["Check again and repeat.", 7]],
    prevention: "Wipe leaves and look closely every month." },
  { condition: "Fungus gnats", signs: ["small_flies"],
    causes: "Larvae live in soil that stays damp.",
    nextSteps: "Watch for flies rising when you disturb the pot.",
    steps: [["Let the top of the soil dry before watering again.", 0], ["Set a yellow sticky trap near the soil.", 0], ["Check whether flies remain.", 14]],
    prevention: "Do not leave soil or saucers wet." },
  { condition: "Powdery mildew", signs: ["white_powder"], weight: 2,
    causes: "A fungus favoured by still air.",
    nextSteps: "Check whether the coating wipes off and whether it is spreading.",
    steps: [isolate, ["Remove the worst leaves and give the plant more air movement.", 0], ["Check for new patches.", 7]],
    prevention: "Space plants and avoid wetting leaves in the evening." },
  { condition: "Leaf spot", signs: ["leaf_spots"],
    causes: "Fungi or bacteria, often spread by water on leaves.",
    nextSteps: "Note whether spots have yellow edges and whether new ones appear.",
    steps: [isolate, ["Remove spotted leaves with a clean blade and keep leaves dry.", 0], ["Check for new spots.", 7]],
    prevention: "Water the soil, not the leaves." },
  { condition: "Not enough light", signs: ["leggy"], weight: 2,
    causes: "The plant is stretching towards brighter light.",
    nextSteps: "Compare the spot with the light this plant needs.",
    steps: [["Move it gradually to a brighter place.", 0], ["Look at whether new growth is compact.", 30]],
    prevention: "Match each plant to the light where it lives." },
  { condition: "Sunburn", signs: ["scorched"], weight: 2,
    causes: "Stronger sun than the leaves are used to.",
    nextSteps: "Damage on the side facing the window points to sun.",
    steps: [["Move it out of harsh direct sun. Scorched patches will not turn green again.", 0]],
    prevention: "Increase light a little at a time." },
];

export function checklist(signs: Sign[], soil: Soil): Diagnosis | null {
  const matched = RULES.flatMap((rule) => {
    if (rule.soil && rule.soil !== soil) return [];
    const seen = rule.signs.filter((s) => signs.includes(s));
    if (!seen.length) return [];
    const score = seen.length + (rule.weight ?? 0) + (rule.soil ? 1 : 0);
    return [{ rule, seen, score }];
  }).sort((a, b) => b.score - a.score).slice(0, 3);
  if (!matched.length) return null;

  const steps = new Map(matched.flatMap(({ rule }) => rule.steps).map(([instruction, inDays]) => [instruction, inDays]));
  return {
    isPlant: true,
    findings: matched.map(({ rule, seen, score }) => ({
      condition: rule.condition,
      confidence: score >= 3 ? "medium" : "low",
      evidence: `You ticked: ${seen.map((s) => SIGNS[s].toLowerCase()).join(", ")}${rule.soil ? `; soil is ${rule.soil}` : ""}.`,
      causes: rule.causes,
      nextSteps: rule.nextSteps,
      needsExpert: rule.needsExpert ?? false,
    })),
    steps: [...steps].slice(0, 8).map(([instruction, inDays]) => ({ instruction, inDays })),
    prevention: [...new Set(matched.map(({ rule }) => rule.prevention))].join(" "),
    followUpEveryDays: 7,
  };
}
