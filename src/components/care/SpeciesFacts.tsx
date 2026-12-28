import { LABELS } from "@/lib/labels";
import { fromCelsius, tempUnit, type Units } from "@/lib/units";
import type { plantSpecies } from "@/db/schema";

const WATER = { keep_moist: "Keep the soil moist", top_dry: "Let the top of the soil dry", half_dry: "Let about half the pot dry", fully_dry: "Let the soil dry out fully" };
const PETS = { toxic: "Toxic to cats and dogs", non_toxic: "Listed as non-toxic to cats and dogs", unknown: "Pet safety unknown" };

/** What the catalogue knows. A missing fact is left out, never filled in. */
export function SpeciesFacts({ species: s, units }: { species: typeof plantSpecies.$inferSelect; units: Units }) {
  const degrees = (c: number) => `${Math.round(fromCelsius(c, units))} ${tempUnit(units)}`;
  const temperature = s.tempMinC !== null && s.tempMaxC !== null ? `${degrees(s.tempMinC)} to ${degrees(s.tempMaxC)}`
    : s.tempMinC !== null ? `Above ${degrees(s.tempMinC)}` : null;
  const light = s.lightMin && s.lightMax
    ? s.lightMin === s.lightMax ? LABELS.light[s.lightMin] : `${LABELS.light[s.lightMin]} to ${LABELS.light[s.lightMax].toLowerCase()}`
    : null;
  const facts: [string, string | null][] = [
    ["Light", light], ["Water", s.dryDown && WATER[s.dryDown]], ["Soil", s.soil && LABELS.soil[s.soil]],
    ["Temperature", temperature], ["Care level", s.difficulty && LABELS.experience[s.difficulty]],
  ];
  return (
    <>
      <p className={`mb-3 font-semibold ${s.toxicityPets === "toxic" ? "text-danger" : ""}`}>{PETS[s.toxicityPets]}</p>
      {s.toxicityNote ? <p className="mb-3">{s.toxicityNote}</p> : null}
      <dl className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {facts.filter(([, v]) => v).map(([term, v]) => <div key={term}><dt className="text-sm text-muted">{term}</dt><dd className="font-medium">{v}</dd></div>)}
      </dl>
      {s.careNotes ? <p className="mb-3">{s.careNotes}</p> : null}
      <p className="text-sm text-muted">
        Source: {s.sources.map((source) => <a key={source.url} href={source.url} className="underline" rel="noreferrer" target="_blank">{source.title}</a>)}
      </p>
    </>
  );
}
