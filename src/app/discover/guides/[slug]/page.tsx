import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { card, link } from "@/components/ui/styles";
import guides from "../../../../../data/guides.json";

export const metadata = { title: "Care guide" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);
  if (!guide) notFound();
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <p className="mb-4"><Link href="/discover/guides" className={link}>Care guides</Link></p>
        <PageHeader title={guide.title} intro={guide.summary} />
      </div>
      <ol className="space-y-3">
        {guide.steps.map((step) => (
          <li key={step.title} className={card}>
            <h2 className="text-lg font-semibold">{step.title}</h2>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
      {guide.safety ? <p className="rounded-control bg-sprout px-3 py-2"><strong>Safety:</strong> {guide.safety}</p> : null}
      <p className="text-sm text-muted">
        Based on {guide.sources.map((s, n) => <span key={s.url}>{n ? " and " : ""}<a href={s.url} className={link}>{s.title}</a></span>)}.
      </p>
    </div>
  );
}
