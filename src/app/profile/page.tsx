import { accountAction } from "@/app/settings-actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { AuthForm } from "@/components/forms/AuthForm";
import { LogoutButton } from "@/components/forms/LogoutButton";
import { PreferencesForm } from "@/components/forms/PreferencesForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { card } from "@/components/ui/styles";
import { getProfile } from "@/server/preferences";
import { requireUser } from "@/server/session";

export const metadata = { title: "Profile and Settings" };

export default async function Page() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  return (
    <>
      <PageHeader title="Profile and Settings" intro={`Signed in as ${user.email}`} />
      <div className="max-w-md space-y-8">
        <section className={card}>
          <h2 className="mb-4 text-xl font-semibold">Account</h2>
          <ActionForm action={accountAction} submit="Save account" fields={[
            { name: "name", label: "Your name", required: true, defaultValue: user.name, maxLength: 80, autoComplete: "name" },
            { name: "handle", label: "Username", defaultValue: profile?.handle ?? "", maxLength: 30, hint: "Shown to others once the community is built. Your email never is." },
            { name: "bio", label: "Short bio", type: "textarea", defaultValue: profile?.bio ?? "", maxLength: 300 },
          ]} />
        </section>
        <section className={card}>
          <h2 className="mb-4 text-xl font-semibold">Preferences</h2>
          <PreferencesForm userId={user.id} next="stay" />
        </section>
        <section className={card}>
          <h2 className="mb-4 text-xl font-semibold">Password</h2>
          <AuthForm mode="change" />
        </section>
        <LogoutButton />
      </div>
    </>
  );
}
