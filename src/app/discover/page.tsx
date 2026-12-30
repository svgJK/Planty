import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { listSpecies } from "@/server/species";

export const metadata: Metadata = { title: "Discover" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; pets?: string }> }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const petSafe = params.pets === "safe";
  const species = await listSpecies({ q, petSafe });
  return (
    <>
      <PageHeader title="Discover" intro="Look up a plant by its common or scientific name. Every entry names its source." />
      <div className="mb-6 flex flex-wrap gap-3">
        <Link href="/discover/recommend" className={button.primary}>Find a plant for my home</Link>
        <Link href="/discover/guides" className={button.secondary}>Care guides</Link>
      </div>
      <form role="search" className="mb-6 flex flex-wrap items-end gap-3">
        <label className="grow">
          <span className="mb-1 block font-medium">Search plants</span>
          <input type="search" name="q" defaultValue={q} maxLength={120} className="w-full rounded-control border border-line bg-surface px-3 py-2.5" />
        </label>
        <label className="flex items-center gap-2 py-2.5">
          <input type="checkbox" name="pets" value="safe" defaultChecked={petSafe} className="h-5 w-5 accent-leaf" />
          Only pet-safe
        </label>
        <button type="submit" className={button.secondary}>Search</button>
      </form>
      {species.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {species.map((s) => (
            <li key={s.id} className={card}>
              <h2 className="text-lg font-semibold"><Link href={`/discover/${s.slug}`} className={link}>{s.commonNames[0] ?? s.scientificName}</Link></h2>
              <p className="text-sm text-muted italic">{s.scientificName}</p>
              <p className="mt-2 text-sm">{s.description}</p>
            </li>
          ))}
        </ul>
      ) : <p>No plant in the catalogue matches. It is still small. <Link href="/discover" className={link}>Show all</Link></p>}
    </>
  );
}
