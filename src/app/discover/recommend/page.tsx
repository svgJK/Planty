import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { optionsFor } from "@/lib/labels";
import { recommend, SMALL_CM, type Wishes } from "@/lib/recommend";
import { listSpecies, speciesLabel } from "@/server/species";

export const metadata = { title: "Find a plant" };

const control = "w-full rounded-control border border-line bg-surface px-3 py-2.5";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const lights = optionsFor("light");
  const light = lights.find((o) => o.value === params.light)?.value as Wishes["light"];
  const coolest = params.coolest?.trim() ? Number(params.coolest) : NaN;
  const wishes: Wishes = {
    light, petSafe: params.petSafe === "on", beginner: params.beginner === "on", lowEffort: params.lowEffort === "on",
    small: params.small === "on", coolestC: Number.isFinite(coolest) ? coolest : undefined,
  };
  const matches = params.go ? recommend(await listSpecies(), wishes) : null;
  const boxes = [
    ["petSafe", "Safe for cats and dogs"], ["beginner", "I am new to plants"], ["lowEffort", "I water now and then"], ["small", `Stays under ${SMALL_CM} cm`],
  ] as const;
  return (
    <div className="max-w-2xl">
      <p className="mb-4"><Link href="/discover" className={link}>Discover</Link></p>
      <PageHeader title="Find a plant" intro="Tell us about the spot. Matches come from the Planty catalogue." />
      <form className="mb-8 space-y-4">
        <label className="block">
          <span className="mb-1 block font-medium">Light in the spot</span>
          <select name="light" defaultValue={light ?? ""} className={control}>
            <option value="">Not sure</option>
            {lights.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block font-medium">Coolest it gets there, in °C</span>
          <input type="number" name="coolest" min={-20} max={45} defaultValue={params.coolest ?? ""} className={control} />
        </label>
        {boxes.map(([name, label]) => (
          <label key={name} className="flex items-center gap-3">
            <input type="checkbox" name={name} defaultChecked={wishes[name]} className="h-5 w-5 accent-leaf" />{label}
          </label>
        ))}
        <button name="go" value="1" className={button.primary}>Show plants</button>
      </form>
      {matches ? (
        matches.length ? (
          <ul className="space-y-3" aria-label="Matching plants">
            {matches.map(({ plant, unknown }) => (
              <li key={plant.id} className={card}>
                <Link href={`/discover/${plant.slug}`} className={link}>{speciesLabel(plant)}</Link>
                <p className="text-sm">{plant.description}</p>
                {unknown.length ? <p className="text-sm text-muted">Not stated by our source: {unknown.join(", ")}.</p> : null}
              </li>
            ))}
          </ul>
        ) : <p role="status">No catalogue plant matches all of that. Try removing one wish.</p>
      ) : null}
    </div>
  );
}
