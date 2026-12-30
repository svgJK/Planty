/** Human wording for stored enum values. */
export const LABELS = {
  journalKind: { note: "Note", milestone: "Milestone", growth: "Growth measurement", repot: "Repotting", health: "Health record" },
  placement: { indoor: "Indoors", outdoor: "Outdoors" },
  light: { low: "Low light", medium: "Medium light", bright_indirect: "Bright, indirect", direct: "Direct sun" },
  potMaterial: { terracotta: "Terracotta", ceramic: "Glazed ceramic", plastic: "Plastic", metal: "Metal", wood: "Wood", fabric: "Fabric", other: "Other" },
  soil: { all_purpose: "All-purpose mix", succulent: "Cactus and succulent mix", orchid_bark: "Orchid bark", aroid: "Chunky aroid mix", peat_based: "Peat-based", coco_coir: "Coco coir", garden: "Garden soil", other: "Other" },
  maturity: { seedling: "Seedling or cutting", young: "Young", mature: "Mature" },
  experience: { beginner: "New to plants", intermediate: "Some experience", expert: "Very experienced" },
  units: { metric: "Metric (cm, °C)", imperial: "Imperial (in, °F)" },
  taskType: { water: "Watering", fertilize: "Fertilising", mist: "Misting", prune: "Pruning", repot: "Repotting", clean_leaves: "Cleaning leaves", soil_check: "Soil checks", pest_check: "Pest checks", custom: "Custom tasks" },
} as const;

export const optionsFor = (group: keyof typeof LABELS) =>
  Object.entries(LABELS[group]).map(([value, label]) => ({ value, label }));
