import { preferencesAction } from "@/app/settings-actions";
import { taskType } from "@/db/schema";
import { LABELS, optionsFor } from "@/lib/labels";
import { getPreferences } from "@/server/preferences";
import { ActionForm } from "./ActionForm";
import type { FieldSpec } from "./Field";
import { LocationHelper } from "./LocationHelper";

export async function PreferencesForm({ userId, next }: { userId: string; next: "stay" | "home" }) {
  const p = await getPreferences(userId);
  const zones = [...new Set([p.timezone, "UTC", ...Intl.supportedValuesOf("timeZone")])].sort();
  const text = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  const fields: FieldSpec[] = [
    { name: "experience", label: "Your experience with plants", type: "select", options: optionsFor("experience"), defaultValue: p.experience },
    { name: "units", label: "Measurement units", type: "select", options: optionsFor("units"), defaultValue: p.units },
    { name: "timezone", label: "Time zone", type: "select", options: zones.map((z) => ({ value: z, label: z.replaceAll("_", " ") })), defaultValue: p.timezone },
    {
      name: "reminderHour", label: "Preferred reminder time", type: "select", defaultValue: String(p.reminderHour),
      options: Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: `${String(h).padStart(2, "0")}:00` })),
      hint: "Reminders are not sent yet. Your choice is saved for when they are.",
    },
    ...taskType.enumValues.map((type): FieldSpec => ({
      name: `remind_${type}`,
      label: LABELS.taskType[type],
      group: "Remind me about",
      type: "checkbox",
      defaultValue: (p.mutedTaskTypes as string[]).includes(type) ? "off" : "on",
    })),
    { name: "locationLabel", label: "City or area", defaultValue: text(p.locationLabel), maxLength: 120 },
    { name: "latitude", label: "Latitude", type: "number", defaultValue: text(p.latitude), hint: "Coordinates will be used for local weather once watering advice is built." },
    { name: "longitude", label: "Longitude", type: "number", defaultValue: text(p.longitude) },
  ];
  return (
    <ActionForm action={preferencesAction.bind(null, next)} fields={fields} submit={next === "home" ? "Finish setup" : "Save preferences"}>
      <LocationHelper detectTimezone={!p.onboardedAt} />
    </ActionForm>
  );
}
