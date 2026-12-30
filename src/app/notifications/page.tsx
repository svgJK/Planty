import type { Metadata } from "next";
import Link from "next/link";
import { PushToggle } from "@/components/notifications/PushToggle";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { listNotifications, pushKey, remind } from "@/server/notify";
import { getPreferences } from "@/server/preferences";
import { requireUser } from "@/server/session";
import { markReadAction } from "./actions";

export const metadata: Metadata = { title: "Reminders" };

export default async function Page() {
  const user = await requireUser();
  await remind(user.id);
  const [all, { timezone }] = await Promise.all([listNotifications(user.id), getPreferences(user.id)]);
  const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: timezone });
  const key = pushKey();
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Reminders" intro="What has needed your attention." />
      <section className={card} aria-labelledby="push">
        <h2 id="push" className="mb-2 text-xl font-semibold">On this device</h2>
        {key ? <PushToggle publicKey={key} /> : <p>Push is not set up on this server, so reminders appear only here.</p>}
      </section>
      {all.some((n) => !n.readAt) ? <form action={markReadAction}><button className={button.secondary}>Mark all as read</button></form> : null}
      {all.length ? (
        <ul className="space-y-3">
          {all.map((n) => (
            <li key={n.id} className={card}>
              <p className={n.readAt ? "text-muted" : "font-semibold"}>{n.title}</p>
              <p className="text-sm text-muted">{n.readAt ? "Read. " : "New. "}{n.body} {day.format(n.createdAt)}</p>
            </li>
          ))}
        </ul>
      ) : <p className="text-muted">No reminders yet. They appear from your chosen time on the day something is due.</p>}
      <p><Link href="/schedule" className={link}>Go to the care schedule</Link></p>
    </div>
  );
}
