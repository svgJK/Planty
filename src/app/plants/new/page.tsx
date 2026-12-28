import { createPlantAction } from "@/app/plants/actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { plantFields } from "@/components/plants/fields";
import { PageHeader } from "@/components/ui/PageHeader";
import { getPreferences } from "@/server/preferences";
import { listRooms } from "@/server/rooms";
import { requireUser } from "@/server/session";

export const metadata = { title: "Add a plant" };

export default async function Page() {
  const user = await requireUser();
  const [{ units }, rooms] = await Promise.all([getPreferences(user.id), listRooms(user.id)]);
  return (
    <div className="max-w-md">
      <PageHeader title="Add a plant" intro="Only the name is needed. The rest will make care advice better." />
      <ActionForm action={createPlantAction} fields={plantFields(units, rooms)} submit="Add plant" />
    </div>
  );
}
