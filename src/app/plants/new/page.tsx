import { createPlantAction } from "@/app/plants/actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { plantFields } from "@/components/plants/fields";
import { PageHeader } from "@/components/ui/PageHeader";
import { getPreferences } from "@/server/preferences";
import { listRooms } from "@/server/rooms";
import { requireUser } from "@/server/session";
import { listSpecies, speciesLabel } from "@/server/species";

export const metadata = { title: "Add a plant" };

export default async function Page({ searchParams }: { searchParams: Promise<{ species?: string }> }) {
  const user = await requireUser();
  const [{ units }, rooms, species] = await Promise.all([getPreferences(user.id), listRooms(user.id), listSpecies()]);
  const slug = (await searchParams).species;
  const chosen = species.find((s) => s.slug === slug)?.id;
  return (
    <div className="max-w-md">
      <PageHeader title="Add a plant" intro="Only the name is needed. The rest will make care advice better." />
      <ActionForm action={createPlantAction} submit="Add plant"
        fields={plantFields(units, rooms, species.map((s) => ({ id: s.id, label: speciesLabel(s) })), undefined, chosen)} />
    </div>
  );
}
