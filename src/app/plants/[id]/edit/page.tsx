import { notFound } from "next/navigation";
import { updatePlantAction } from "@/app/plants/actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { plantFields } from "@/components/plants/fields";
import { PageHeader } from "@/components/ui/PageHeader";
import { can } from "@/server/access";
import { getPlant } from "@/server/plants";
import { getPreferences } from "@/server/preferences";
import { listRooms } from "@/server/rooms";
import { requireUser } from "@/server/session";
import { listSpecies, speciesLabel } from "@/server/species";

export const metadata = { title: "Edit plant" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const found = await getPlant(user.id, (await params).id);
  if (!found || !can(found.role, "edit")) notFound();
  const [{ units }, rooms, species] = await Promise.all([getPreferences(user.id), listRooms(found.plant.ownerId), listSpecies()]);
  const choices = species.map((s) => ({ id: s.id, label: speciesLabel(s) }));
  return (
    <div className="max-w-md">
      <PageHeader title={`Edit ${found.plant.nickname}`} intro="Change anything that is different now." />
      <ActionForm action={updatePlantAction.bind(null, found.plant.id)} fields={plantFields(units, rooms, choices, found.plant)} submit="Save changes" />
    </div>
  );
}
