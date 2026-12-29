import type { Metadata } from "next";
import Link from "next/link";
import { identifyAction } from "@/app/plants/actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { link } from "@/components/ui/styles";
import { identificationAvailable } from "@/server/identify";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Identify" };

export default async function Page() {
  await requireUser();
  return (
    <div className="max-w-md">
      <PageHeader title="Identify" intro="Find out what a plant is from a photo." />
      {identificationAvailable() ? (
        <>
          <ActionForm action={identifyAction} submit="Identify plant" fields={[{
            name: "photo", label: "Photo of one plant", type: "file", accept: "image/jpeg,image/png,image/webp", required: true,
            hint: "A clear leaf or flower works best. On a phone you can take the photo now.",
          }]} />
          <p className="mt-4 text-sm text-muted">Your photo is sent to Pl@ntNet, which does the identification. Location data is removed first.</p>
        </>
      ) : (
        <p role="status">Identification is not set up on this server. You can still <Link href="/plants/new" className={link}>add a plant by hand</Link> or <Link href="/discover" className={link}>search the catalogue</Link>.</p>
      )}
    </div>
  );
}
