import Link from "next/link";
import { notFound } from "next/navigation";
import { addPhotoAction, coverAction, deletePlantAction, removePhotoAction } from "@/app/plants/actions";
import { CarePanel } from "@/components/care/CarePanel";
import { CaseList } from "@/components/care/CaseList";
import { ActionForm } from "@/components/forms/ActionForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { LABELS } from "@/lib/labels";
import { fromCm, lengthUnit } from "@/lib/units";
import { can } from "@/server/access";
import { getPlantCare } from "@/server/care";
import { listCases } from "@/server/doctor";
import { getPlant } from "@/server/plants";
import { getPreferences } from "@/server/preferences";
import { requireUser } from "@/server/session";
import { carers } from "@/server/sharing";

export const metadata = { title: "Plant" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const found = await getPlant(user.id, (await params).id);
  if (!found) notFound();
  const { plant, roomName, photos, role } = found;
  const { units, timezone } = await getPreferences(user.id);
  const care = await getPlantCare(user.id, plant.id);
  const cases = await listCases(user.id, plant.id);
  const people = await carers(plant.id);
  const length = (cm: number | null) => (cm === null ? null : `${fromCm(cm, units)} ${lengthUnit(units)}`);
  const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: timezone });
  const facts: [string, string | null][] = [
    ["Common name", plant.commonName],
    ["Room", roomName],
    ["Got on", plant.acquiredOn && new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(plant.acquiredOn))],
    ["Pot width", length(plant.potDiameterCm)],
    ["Pot depth", length(plant.potHeightCm)],
    ["Pot material", plant.potMaterial && LABELS.potMaterial[plant.potMaterial]],
    ["Soil", plant.soil && LABELS.soil[plant.soil]],
    ["Drainage holes", plant.hasDrainage === null ? null : plant.hasDrainage ? "Yes" : "No"],
    ["Stage", plant.maturity && LABELS.maturity[plant.maturity]],
    ["Height", length(plant.heightCm)],
  ];
  const known = facts.filter(([, value]) => value);
  const editable = can(role, "edit");

  return (
    <>
      <p className="mb-4"><Link href="/plants" className={link}>All plants</Link></p>
      <PageHeader title={plant.nickname} intro={plant.scientificName ?? plant.commonName ?? "Species not set"} />
      <p className="mb-6"><Link href={`/plants/${plant.id}/journal`} className={button.secondary}>Journal and growth</Link></p>
      <div className="space-y-6">
        <section className={card} aria-labelledby="details">
          <h2 id="details" className="mb-3 text-xl font-semibold">Details</h2>
          {known.length ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
              {known.map(([term, value]) => (
                <div key={term}><dt className="text-sm text-muted">{term}</dt><dd className="font-medium break-words">{value}</dd></div>
              ))}
            </dl>
          ) : <p className="text-muted">No details added yet.</p>}
          {plant.notes ? <p className="mt-4 whitespace-pre-wrap break-words">{plant.notes}</p> : null}
          {editable ? <p className="mt-4"><Link href={`/plants/${plant.id}/edit`} className={button.secondary}>Edit details</Link></p> : null}
        </section>

        {care ? <CarePanel plantId={plant.id} care={care} units={units} people={people} /> : null}

        {can(role, "care") ? (
          <section className={card} aria-labelledby="health">
            <h2 id="health" className="mb-3 text-xl font-semibold">Health</h2>
            {cases.length ? <div className="mb-4"><CaseList cases={cases} timezone={timezone} /></div> : <p className="mb-4 text-muted">No problems recorded.</p>}
            <Link href={`/doctor?plant=${plant.id}`} className={button.secondary}>Ask Dr. Planty</Link>
          </section>
        ) : null}

        <section className={card} aria-labelledby="photos">
          <h2 id="photos" className="mb-3 text-xl font-semibold">Photos</h2>
          {photos.length ? (
            <ul className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {photos.map((photo) => (
                <li key={photo.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/images/${photo.imageId}`} alt={`${plant.nickname}, added ${day.format(photo.takenAt)}`} className="aspect-square w-full rounded-control object-cover" />
                  <p className="mt-1 text-sm text-muted">{day.format(photo.takenAt)}{photo.isCover ? ". Cover photo" : ""}</p>
                  {editable ? (
                    <div className="mt-1 flex gap-4 text-sm">
                      {photo.isCover ? null : <form action={coverAction.bind(null, plant.id, photo.id)}><button className={link}>Make cover</button></form>}
                      <form action={removePhotoAction.bind(null, plant.id, photo.id)}><button className="font-semibold text-danger underline">Remove</button></form>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : <p className="mb-4 text-muted">No photos yet.</p>}
          {editable ? (
            <ActionForm action={addPhotoAction.bind(null, plant.id)} submit="Upload photo" variant="secondary"
              fields={[{ name: "photo", label: "Add a photo", type: "file", accept: "image/jpeg,image/png,image/webp", required: true, hint: "JPEG, PNG or WebP, up to 8 MB. Location data is removed." }]} />
          ) : null}
        </section>

        {can(role, "manage") ? (
          <details className="rounded-card border border-line p-4">
            <summary className="cursor-pointer font-semibold text-danger">Delete this plant</summary>
            <p className="my-3">This removes {plant.nickname}, its photos and its history. It cannot be undone.</p>
            <form action={deletePlantAction.bind(null, plant.id)}><button className={button.danger}>Delete {plant.nickname}</button></form>
          </details>
        ) : null}
      </div>
    </>
  );
}
