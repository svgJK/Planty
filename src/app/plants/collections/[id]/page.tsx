import Link from "next/link";
import { notFound } from "next/navigation";
import { addToCollectionAction, deleteCollectionAction, removeFromCollectionAction } from "@/app/plants/journal-actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { getCollection } from "@/server/collections";
import { listPlants } from "@/server/plants";
import { requireUser } from "@/server/session";

export const metadata = { title: "Collection" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const collection = await getCollection(user.id, (await params).id);
  if (!collection) notFound();
  const inside = new Set(collection.plants.map((p) => p.id));
  const others = (await listPlants(user.id)).filter((p) => !inside.has(p.id));
  return (
    <div className="max-w-2xl space-y-6">
      <p><Link href="/plants/collections" className={link}>All collections</Link></p>
      <PageHeader title={collection.name} intro={collection.includesAllPlants ? "Every plant you have." : "The plants in this collection."} />
      {collection.plants.length ? (
        <ul className="space-y-3">
          {collection.plants.map((p) => (
            <li key={p.id} className={`${card} flex items-center justify-between gap-3`}>
              <Link href={`/plants/${p.id}`} className={link}>{p.nickname}</Link>
              {collection.includesAllPlants ? null : (
                <form action={removeFromCollectionAction.bind(null, collection.id, p.id)}>
                  <button className="text-sm font-semibold text-danger underline">Take out {p.nickname}</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      ) : <p className="text-muted">No plants here yet.</p>}
      {!collection.includesAllPlants && others.length ? (
        <section className={card} aria-label="Add a plant">
          <ActionForm action={addToCollectionAction.bind(null, collection.id)} submit="Add to collection" variant="secondary"
            fields={[{ name: "plantId", label: "Add a plant", type: "select", options: others.map((p) => ({ value: p.id, label: p.nickname })) }]} />
        </section>
      ) : null}
      <details className="rounded-card border border-line p-4">
        <summary className="cursor-pointer font-semibold text-danger">Delete this collection</summary>
        <p className="my-3">Your plants are kept. Anyone this collection is shared with loses access.</p>
        <form action={deleteCollectionAction.bind(null, collection.id)}><button className={button.danger}>Delete {collection.name}</button></form>
      </details>
    </div>
  );
}
