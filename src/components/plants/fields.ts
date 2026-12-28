import type { FieldSpec } from "@/components/forms/Field";
import { plants } from "@/db/schema";
import { optionsFor } from "@/lib/labels";
import { fromCm, lengthUnit, type Units } from "@/lib/units";

type Plant = typeof plants.$inferSelect;
const unset = { value: "", label: "Not sure" };

type Choice = { id: string; label: string };

export function plantFields(units: Units, rooms: { id: string; name: string }[], species: Choice[], plant?: Plant, chosen?: string): FieldSpec[] {
  const text = (v: string | null | undefined) => v ?? "";
  const length = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(fromCm(v, units)));
  const u = lengthUnit(units);
  return [
    { name: "nickname", label: "Name", required: true, maxLength: 80, defaultValue: text(plant?.nickname), hint: "Whatever you call it." },
    { name: "speciesId", label: "Plant type", type: "select", defaultValue: plant?.speciesId ?? chosen ?? "", hint: "Choosing one gives you care advice for it.",
      options: [{ value: "", label: "Not in the list" }, ...species.map((s) => ({ value: s.id, label: s.label }))] },
    { name: "commonName", label: "Common name", maxLength: 120, defaultValue: text(plant?.commonName) },
    { name: "scientificName", label: "Scientific name", maxLength: 120, defaultValue: text(plant?.scientificName) },
    { name: "locationId", label: "Room", type: "select", defaultValue: text(plant?.locationId), options: [{ value: "", label: "No room" }, ...rooms.map((r) => ({ value: r.id, label: r.name }))] },
    { name: "acquiredOn", label: "Date you got it", type: "date", defaultValue: text(plant?.acquiredOn) },
    { name: "potDiameter", label: `Pot width (${u})`, type: "number", defaultValue: length(plant?.potDiameterCm) },
    { name: "potHeight", label: `Pot depth (${u})`, type: "number", defaultValue: length(plant?.potHeightCm) },
    { name: "potMaterial", label: "Pot material", type: "select", defaultValue: text(plant?.potMaterial), options: [unset, ...optionsFor("potMaterial")] },
    { name: "soil", label: "Soil", type: "select", defaultValue: text(plant?.soil), options: [unset, ...optionsFor("soil")] },
    { name: "hasDrainage", label: "Drainage holes", type: "select", defaultValue: plant?.hasDrainage === true ? "yes" : plant?.hasDrainage === false ? "no" : "", options: [unset, { value: "yes", label: "Yes" }, { value: "no", label: "No" }] },
    { name: "maturity", label: "Stage", type: "select", defaultValue: text(plant?.maturity), options: [unset, ...optionsFor("maturity")] },
    { name: "height", label: `Plant height (${u})`, type: "number", defaultValue: length(plant?.heightCm) },
    { name: "notes", label: "Notes", type: "textarea", maxLength: 2000, defaultValue: text(plant?.notes) },
  ];
}
