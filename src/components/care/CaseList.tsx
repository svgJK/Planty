import Link from "next/link";
import { card, link } from "@/components/ui/styles";
import type { listCases } from "@/server/doctor";

export const CASE_STATUS = { open: "Open", recovering: "Recovering", resolved: "Resolved" };

export function CaseList({ cases, timezone }: { cases: Awaited<ReturnType<typeof listCases>>; timezone: string }) {
  const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: timezone });
  return (
    <ul className="space-y-3">
      {cases.map((c) => (
        <li key={c.id} className={card}>
          <Link href={`/doctor/${c.id}`} className={link}>{c.condition}</Link>
          <p className="text-sm text-muted">{c.nickname ?? "A plant not in your collection"}. {CASE_STATUS[c.status]}. {day.format(c.createdAt)}</p>
        </li>
      ))}
    </ul>
  );
}
