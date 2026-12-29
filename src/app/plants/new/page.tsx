import { createPlantAction, identifiedPlantAction } from "@/app/plants/actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { plantFields } from "@/components/plants/fields";
import { PageHeader } from "@/components/ui/PageHeader";
import { getIdentification } from "@/server/identify";
import { getPreferences } from "@/server/preferences";
import { listRooms } from "@/server/rooms";
import { requireUser } from "@/server/session";
import { findSpeciesByName, listSpecies, speciesLabel } from "@/server/species";

export const metadata = { title: "Add a plant" };

export default async function Page({ searchParams }: { searchParams: Promise<{ species?: string; identification?: string; choice?: string }> }) {
  const user = await requireUser();
  const [{ units }, rooms, species] = await Promise.all([getPreferences(user.id), listRooms(user.id), listSpecies()]);
  const params = await searchParams;
  // Arriving from an identification: fill in the names of the chosen match.
  const identification = typeof params.identification === "string" ? await getIdentification(user.id, params.identification) : null;
  const match = identification?.results[Number(params.choice ?? 0)];
  const known = match ? await findSpeciesByName(match.scientificName) : null;
  const chosen = known?.id ?? species.find((s) => s.slug === params.species)?.id;
  const fields = plantFields(units, rooms, species.map((s) => ({ id: s.id, label: speciesLabel(s) })), undefined, chosen).map((field) =>
    match && field.name === "scientificName" ? { ...field, defaultValue: match.scientificName }
    : match && field.name === "commonName" ? { ...field, defaultValue: match.commonNames[0] ?? "" }
    : field);
  return (
    <div className="max-w-md">
      <PageHeader title="Add a plant" intro="Only the name is needed. The rest will make care advice better." />
      <ActionForm submit="Add plant" fields={fields}
        action={identification && match ? identifiedPlantAction.bind(null, identification.id) : createPlantAction} />
    </div>
  );
}
