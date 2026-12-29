import type { Metadata } from "next";
import { CaseList } from "@/components/care/CaseList";
import { ActionForm } from "@/components/forms/ActionForm";
import type { FieldSpec } from "@/components/forms/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { SIGNS } from "@/lib/checklist";
import { aiAvailable, listCases } from "@/server/doctor";
import { listPlants } from "@/server/plants";
import { getPreferences } from "@/server/preferences";
import { requireUser } from "@/server/session";
import { diagnoseAction } from "./actions";

export const metadata: Metadata = { title: "Dr. Planty" };

export default async function Page({ searchParams }: { searchParams: Promise<{ plant?: string }> }) {
  const user = await requireUser();
  const { plant } = await searchParams;
  const [plants, cases, { timezone }] = await Promise.all([listPlants(user.id), listCases(user.id), getPreferences(user.id)]);
  const ai = aiAvailable();
  const accept = "image/jpeg,image/png,image/webp";
  const fields: FieldSpec[] = [
    { name: "plantId", label: "Which plant?", type: "select", defaultValue: plants.some((p) => p.id === plant) ? plant : "",
      options: [{ value: "", label: "Not in my collection" }, ...plants.map((p) => ({ value: p.id, label: p.nickname }))] },
    ...Object.entries(SIGNS).map(([name, label]): FieldSpec => ({ name, label, type: "checkbox", group: "What do you see?" })),
    { name: "soil", label: "How is the soil?", type: "select", options: [
      { value: "", label: "Not sure" }, { value: "dry", label: "Dry" }, { value: "moist", label: "Moist" }, { value: "wet", label: "Wet" }] },
    { name: "description", label: "Anything else?", type: "textarea", maxLength: 1500, hint: "When it started, and anything that changed." },
    { name: "photo1", label: "Photo of the whole plant", type: "file", accept },
    { name: "photo2", label: "Close-up of the problem", type: "file", accept },
    { name: "photo3", label: "Another angle", type: "file", accept },
    ...(ai ? [{ name: "useAi", type: "checkbox", label: "Use AI. I am 18 or older and agree that my photos and notes are sent to Google." } as FieldSpec] : []),
  ];
  return (
    <div className="max-w-xl">
      <PageHeader title="Dr. Planty" intro="Work out what might be wrong with an unwell plant." />
      <p className="mb-6 text-sm text-muted">
        {ai
          ? "With AI ticked, Google's Gemini reads your photos and notes. On its free tier Google may keep them to improve its products, and people may review them, so leave out faces and personal details. Without AI, a fixed checklist uses the signs you tick and does not look at photos."
          : "AI is not set up on this server. Dr. Planty uses a fixed checklist of the signs you tick. It does not look at photos; they are only kept with your case."}
      </p>
      <ActionForm action={diagnoseAction} submit="Check my plant" fields={fields} />
      {cases.length ? (
        <section className="mt-10" aria-labelledby="past">
          <h2 id="past" className="mb-3 text-xl font-semibold">Your cases</h2>
          <CaseList cases={cases} timezone={timezone} />
        </section>
      ) : null}
    </div>
  );
}
