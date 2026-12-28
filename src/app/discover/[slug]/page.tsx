import Link from "next/link";
import { notFound } from "next/navigation";
import { SpeciesFacts } from "@/components/care/SpeciesFacts";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { getPreferences } from "@/server/preferences";
import { getUser } from "@/server/session";
import { getSpecies } from "@/server/species";

type Props = { params: Promise<{ slug: string }> };
export const generateMetadata = async ({ params }: Props) => ({ title: (await getSpecies((await params).slug))?.commonNames[0] ?? "Plant" });

export default async function Page({ params }: Props) {
  const species = await getSpecies((await params).slug);
  if (!species) notFound();
  const user = await getUser();
  const units = user ? (await getPreferences(user.id)).units : "metric";
  return (
    <>
      <p className="mb-4"><Link href="/discover" className={link}>All plants in the catalogue</Link></p>
      <PageHeader title={species.commonNames[0] ?? species.scientificName} intro={`${species.scientificName}${species.family ? `, ${species.family}` : ""}`} />
      <section className={`${card} mb-6`} aria-labelledby="needs">
        <h2 id="needs" className="mb-3 text-xl font-semibold">What it needs</h2>
        {species.description ? <p className="mb-3">{species.description}</p> : null}
        <SpeciesFacts species={species} units={units} />
        {species.commonNames.length > 1 ? <p className="mt-3 text-sm text-muted">Also called {species.commonNames.slice(1).join(", ")}.</p> : null}
      </section>
      <Link href={`/plants/new?species=${species.slug}`} className={button.primary}>Add to my plants</Link>
    </>
  );
}
