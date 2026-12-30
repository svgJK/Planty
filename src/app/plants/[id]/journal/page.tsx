import Link from "next/link";
import { notFound } from "next/navigation";
import { addEntryAction, deleteEntryAction } from "@/app/plants/journal-actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { todayIn } from "@/lib/care";
import { LABELS, optionsFor } from "@/lib/labels";
import { fromCm, lengthUnit } from "@/lib/units";
import { can } from "@/server/access";
import { getPlantCare, TASK_TITLES } from "@/server/care";
import { listEntries } from "@/server/journal";
import { getPlant } from "@/server/plants";
import { getPreferences } from "@/server/preferences";
import { requireUser } from "@/server/session";

export const metadata = { title: "Plant journal" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ a?: string; b?: string }> };

export default async function Page({ params, searchParams }: Props) {
  const user = await requireUser();
  const { id } = await params;
  const found = await getPlant(user.id, id);
  if (!found) notFound();
  const { plant, photos, role } = found;
  const [entries, care, { units, timezone }, picked] = await Promise.all([
    listEntries(user.id, plant.id), getPlantCare(user.id, plant.id), getPreferences(user.id), searchParams,
  ]);

  const utc = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
  const date = (day: string) => utc.format(new Date(day));
  const length = (cm: number) => `${fromCm(cm, units)} ${lengthUnit(units)}`;
  const oldestFirst = [...photos].reverse().map((p) => ({ ...p, day: todayIn(timezone, p.takenAt) }));
  const before = oldestFirst.find((p) => p.id === picked.a) ?? oldestFirst[0];
  const after = oldestFirst.find((p) => p.id === picked.b) ?? oldestFirst.at(-1);
  const growth = (entries ?? []).filter((e) => e.heightCm !== null).reverse();
  const photoOptions = oldestFirst.map((p, i) => ({ value: p.id, label: `Photo ${i + 1}, ${date(p.day)}` }));

  const timeline = [
    ...(entries ?? []).map((e) => ({
      key: e.id, day: e.occurredOn, title: LABELS.journalKind[e.kind], body: e.body, heightCm: e.heightCm, imageId: e.imageId,
      by: e.authorId === user.id ? null : (e.author ?? "Someone who has left"),
      removable: can(role, "edit") || (e.authorId === user.id && can(role, "care")),
    })),
    ...(care?.history ?? []).filter((h) => h.outcome === "done").map((h) => ({
      key: h.id, day: h.day, title: h.type === "custom" ? "Custom care task done" : `Care: ${TASK_TITLES[h.type]}`, body: null, heightCm: null, imageId: null, by: null, removable: false,
    })),
  ].sort((a, b) => b.day.localeCompare(a.day));

  return (
    <div className="max-w-3xl">
      <p className="mb-4"><Link href={`/plants/${plant.id}`} className={link}>Back to {plant.nickname}</Link></p>
      <PageHeader title={`${plant.nickname}'s journal`} intro="Notes, growth, repotting, health and photos over time." />
      <div className="space-y-6">
        {can(role, "care") ? (
          <section className={card} aria-labelledby="add">
            <h2 id="add" className="mb-3 text-xl font-semibold">Add an entry</h2>
            <ActionForm action={addEntryAction.bind(null, plant.id)} submit="Add to journal" fields={[
              { name: "kind", label: "Kind", type: "select", options: optionsFor("journalKind"), defaultValue: "note" },
              { name: "occurredOn", label: "Date", type: "date", defaultValue: todayIn(timezone, new Date()), required: true },
              { name: "body", label: "Note", type: "textarea", maxLength: 2000 },
              { name: "height", label: `Height (${lengthUnit(units)})`, type: "number", hint: "Needed for a growth measurement." },
              ...(photoOptions.length ? [{ name: "photoId", label: "Photo", type: "select" as const, options: [{ value: "", label: "No photo" }, ...photoOptions] }] : []),
            ]} />
          </section>
        ) : null}

        <section className={card} aria-labelledby="growth">
          <h2 id="growth" className="mb-3 text-xl font-semibold">Growth</h2>
          {growth.length ? (
            <table className="w-full text-left">
              <thead><tr><th scope="col" className="py-1">Date</th><th scope="col">Height</th><th scope="col">Change</th></tr></thead>
              <tbody>
                {growth.map((entry, i) => {
                  const change = i ? entry.heightCm! - growth[i - 1].heightCm! : null;
                  return (
                    <tr key={entry.id} className="border-t border-line">
                      <td className="py-1">{date(entry.occurredOn)}</td>
                      <td>{length(entry.heightCm!)}</td>
                      <td>{change === null ? "First measurement" : `${change < 0 ? "−" : "+"}${length(Math.abs(change))}`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : <p className="text-muted">Add a height to an entry to follow how this plant grows.</p>}
        </section>

        <section className={card} aria-labelledby="compare">
          <h2 id="compare" className="mb-3 text-xl font-semibold">Compare photos</h2>
          {before && after && oldestFirst.length > 1 ? (
            <>
              <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
                {([["a", "First photo", before.id], ["b", "Second photo", after.id]] as const).map(([name, label, value]) => (
                  <label key={name} className="font-medium">
                    <span className="mb-1 block">{label}</span>
                    <select key={value} name={name} defaultValue={value} className="rounded-control border border-line bg-surface px-3 py-2.5">
                      {photoOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </label>
                ))}
                <button className={button.secondary}>Compare</button>
              </form>
              <div className="grid grid-cols-2 gap-4">
                {[before, after].map((photo, i) => (
                  <figure key={`${i}-${photo.id}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/images/${photo.imageId}`} alt={`${plant.nickname} on ${date(photo.day)}`} className="aspect-square w-full rounded-control object-cover" />
                    <figcaption className="mt-1 text-sm text-muted">{date(photo.day)}</figcaption>
                  </figure>
                ))}
              </div>
            </>
          ) : <p className="text-muted">Add at least two photos on the plant&apos;s page to compare them.</p>}
        </section>

        <section aria-labelledby="timeline">
          <h2 id="timeline" className="mb-3 text-xl font-semibold">Timeline</h2>
          {timeline.length ? (
            <ol className="space-y-3">
              {timeline.map((item) => (
                <li key={item.key} className={card}>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-muted">{date(item.day)}{item.by ? ` by ${item.by}` : ""}</p>
                  {item.heightCm !== null ? <p>Height {length(item.heightCm)}</p> : null}
                  {item.body ? <p className="whitespace-pre-wrap break-words">{item.body}</p> : null}
                  {item.imageId ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/images/${item.imageId}`} alt={`${plant.nickname}, ${item.title}`} className="mt-2 w-40 rounded-control" />
                  ) : null}
                  {item.removable ? <form action={deleteEntryAction.bind(null, plant.id, item.key)} className="mt-2 text-sm"><button className="font-semibold text-danger underline">Remove entry</button></form> : null}
                </li>
              ))}
            </ol>
          ) : <p className="text-muted">Nothing yet. Entries and finished care appear here.</p>}
        </section>
      </div>
    </div>
  );
}
