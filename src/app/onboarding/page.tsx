import { PreferencesForm } from "@/components/forms/PreferencesForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/server/session";

export const metadata = { title: "Set up Planty" };

export default async function Page() {
  const user = await requireUser();
  return (
    <div className="max-w-md">
      <PageHeader title="Set up Planty" intro="A few details make care advice fit where you live. You can change them later." />
      <PreferencesForm userId={user.id} next="home" />
    </div>
  );
}
