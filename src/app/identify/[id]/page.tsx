import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { getIdentification } from "@/server/identify";
import { requireUser } from "@/server/session";
import { findSpeciesByName } from "@/server/species";

export const metadata = { title: "Identification result" };

const confidence = (score: number) => (score >= 0.5 ? "Likely" : score >= 0.2 ? "Possible" : "Unsure");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const found = await getIdentification(user.id, (await params).id);
  if (!found) notFound();
  const matches = await Promise.all(found.results.map(async (r) => ({ ...r, species: await findSpeciesByName(r.scientificName) })));
  return (
    <div className="max-w-xl">
      <PageHeader title="What it could be" intro="Matches from Pl@ntNet, most likely first. A photo can mislead, so compare before you decide." />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/images/${found.imageId}`} alt="The photo you identified" className="mb-5 max-h-72 rounded-card object-cover" />
      <ol className="space-y-3">
        {matches.map((m, i) => (
          <li key={m.scientificName} className={card}>
            <h2 className="text-lg font-semibold">{m.commonNames[0] ?? m.scientificName}</h2>
            <p className="text-sm text-muted italic">{m.scientificName}</p>
            <p className="my-2">{confidence(m.score)}: {Math.round(m.score * 100)}% match score</p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href={`/plants/new?identification=${found.id}&choice=${i}`} className={i === 0 ? button.primary : button.secondary}
                aria-label={`Add ${m.scientificName} to my plants`}>Add to my plants</Link>
              {m.species ? <Link href={`/discover/${m.species.slug}`} className={link}>Care information</Link> : null}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-6"><Link href="/identify" className={link}>Try another photo</Link></p>
    </div>
  );
}
