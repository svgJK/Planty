import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { card, link } from "@/components/ui/styles";
import guides from "../../../../data/guides.json";

export const metadata = { title: "Care guides" };

export default function Page() {
  return (
    <div className="max-w-2xl">
      <p className="mb-4"><Link href="/discover" className={link}>Discover</Link></p>
      <PageHeader title="Care guides" intro="Short, practical steps with their sources." />
      <ul className="space-y-3">
        {guides.map((g) => (
          <li key={g.slug} className={card}>
            <Link href={`/discover/guides/${g.slug}`} className={link}>{g.title}</Link>
            <p className="text-sm text-muted">{g.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
