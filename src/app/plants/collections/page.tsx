import Link from "next/link";
import { createCollectionAction } from "@/app/plants/journal-actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { card, link } from "@/components/ui/styles";
import { listCollections } from "@/server/collections";
import { requireUser } from "@/server/session";

export const metadata = { title: "Collections" };

export default async function Page() {
  const user = await requireUser();
  const all = await listCollections(user.id);
  return (
    <div className="max-w-2xl space-y-6">
      <p><Link href="/plants" className={link}>All plants</Link></p>
      <PageHeader title="Collections" intro="Group plants your own way, such as by balcony, herbs or favourites." />
      {all.length ? (
        <ul className="space-y-3">
          {all.map((c) => (
            <li key={c.id} className={card}>
              <Link href={`/plants/collections/${c.id}`} className={link}>{c.name}</Link>
              <p className="text-sm text-muted">{c.includesAllPlants ? "All plants" : `${c.plantCount} ${c.plantCount === 1 ? "plant" : "plants"}`}</p>
            </li>
          ))}
        </ul>
      ) : <p className="text-muted">No collections yet.</p>}
      <section className={card} aria-labelledby="new">
        <h2 id="new" className="mb-3 text-xl font-semibold">New collection</h2>
        <ActionForm action={createCollectionAction} submit="Create collection" fields={[{ name: "name", label: "Name", required: true, maxLength: 60 }]} />
      </section>
    </div>
  );
}
