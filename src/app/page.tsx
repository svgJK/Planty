import Link from "next/link";
import { Agenda } from "@/components/care/Agenda";
import { PlantCard } from "@/components/plants/PlantCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { getAgenda } from "@/server/care";
import { remind, unreadCount } from "@/server/notify";
import { listPlants } from "@/server/plants";
import { getPreferences } from "@/server/preferences";
import { listRooms } from "@/server/rooms";
import { getUser } from "@/server/session";

export default async function Home() {
  const user = await getUser();
  if (!user) {
    return (
      <>
        <PageHeader title="Your plants, looked after" intro="Keep each plant's details, photos and room in one place. Planty works out when to check each one." />
        <section className="mx-auto max-w-sm text-center drop-shadow-md">
          <div className="plant-tag">
            <h2 className="text-2xl font-bold">Start your collection</h2>
            <p className="mt-2 mb-5 text-muted">Free to use while Planty is in development.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/register" className={button.primary}>Create an account</Link>
              <Link href="/login" className={button.secondary}>Log in</Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  const [plants, rooms, preferences, agenda] = await Promise.all([listPlants(user.id), listRooms(user.id), getPreferences(user.id), getAgenda(user.id)]);
  await remind(user.id);
  const unread = await unreadCount(user.id);
  const due = agenda.tasks.filter((t) => t.due <= agenda.today);
  const unplaced = plants.filter((p) => !p.roomName).length;
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  return (
    <>
      <PageHeader title={`Hello, ${user.name}`} intro={plants.length ? `You have ${count(plants.length, "plant")} in ${count(rooms.length, "room")}.` : "Add your first plant to get started."} />
      {preferences.onboardedAt ? null : (
        <p className={`${card} mb-6`}>Setup is not finished. <Link href="/onboarding" className={link}>Set your units and location</Link>.</p>
      )}
      {unplaced > 0 && rooms.length > 0 ? <p className="mb-6">{count(unplaced, "plant")} without a room. Open a plant to set one.</p> : null}
      <div className="mb-6 flex flex-wrap gap-3">
        <Link href="/plants/new" className={button.primary}>Add a plant</Link>
        <Link href="/plants/rooms" className={button.secondary}>Rooms</Link>
        <Link href="/light" className={button.secondary}>Light meter</Link>
        <Link href="/share" className={button.secondary}>Care Share</Link>
        <Link href="/notifications" className={button.secondary}>Reminders{unread ? ` (${unread} new)` : ""}</Link>
      </div>
      <Agenda id="due" title="To do today" tasks={due.slice(0, 5)} />
      {due.length > 5 ? <p className="mb-8"><Link href="/schedule" className={link}>See all {due.length} tasks</Link></p> : null}
      {agenda.weather && due.length ? <p className="mb-8 text-sm text-muted">Weather data by <a className="underline" href="https://open-meteo.com/">Open-Meteo.com</a>.</p> : null}
      {plants.length ? (
        <section aria-labelledby="yours">
          <h2 id="yours" className="mb-4 text-2xl font-bold">Your plants</h2>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {plants.slice(0, 6).map((p) => <li key={p.id}><PlantCard plant={p} /></li>)}
          </ul>
          {plants.length > 6 ? <p className="mt-4"><Link href="/plants" className={link}>See all {plants.length}</Link></p> : null}
        </section>
      ) : null}
    </>
  );
}
