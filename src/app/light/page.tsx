import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/forms/ActionForm";
import { LightMeter } from "@/components/light/LightMeter";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { LABELS, optionsFor } from "@/lib/labels";
import { getRoomLight } from "@/server/light";
import { getPreferences } from "@/server/preferences";
import { listRooms } from "@/server/rooms";
import { requireUser } from "@/server/session";
import { manualLightAction } from "./actions";

export const metadata: Metadata = { title: "Light meter" };

const SOURCES = { sensor: "Sensor", camera_estimate: "Camera estimate", manual: "Your judgement" };
const VERDICTS = { fits: "Suits this spot", too_dim: "Wants more light", too_bright: "Wants less light", unknown: "Its light needs are not known" };

export default async function Page({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const user = await requireUser();
  const [rooms, { timezone }, picked] = await Promise.all([listRooms(user.id), getPreferences(user.id), searchParams]);
  const roomId = rooms.find((r) => r.id === picked.room)?.id ?? rooms[0]?.id;
  const room = roomId ? await getRoomLight(user.id, roomId) : null;
  const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: timezone });
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Light meter" intro="Find out how much light a spot gets and whether your plants are in the right place." />
      {!room ? (
        <p>Add a room first, then measure it here. <Link href="/plants/rooms" className={link}>Add a room</Link></p>
      ) : (
        <>
          <form method="get" className="flex flex-wrap items-end gap-3">
            <label className="font-medium">
              <span className="mb-1 block">Room</span>
              <select key={room.id} name="room" defaultValue={room.id} className="rounded-control border border-line bg-surface px-3 py-2.5">
                {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </label>
            <button className={button.secondary}>Show room</button>
          </form>
          <section key={room.id} className={card} aria-labelledby="measure">
            <h2 id="measure" className="mb-1 text-xl font-semibold break-words">{room.name}</h2>
            <p className="mb-4">Now recorded as: <strong>{room.light ? LABELS.light[room.light] : "not set"}</strong></p>
            <div className="space-y-6">
              <LightMeter roomId={room.id} />
              <ActionForm action={manualLightAction.bind(null, room.id)} submit="Save my judgement" variant="secondary" fields={[
                { name: "level", label: "Or choose the level yourself", type: "select", options: optionsFor("light"), defaultValue: room.light ?? "medium" },
              ]} />
            </div>
          </section>
          <section className={card} aria-labelledby="fit">
            <h2 id="fit" className="mb-3 text-xl font-semibold">Plants in this room</h2>
            {room.plants.length ? (
              <ul className="space-y-3">
                {room.plants.map((p) => (
                  <li key={p.id}>
                    <Link href={`/plants/${p.id}`} className={link}>{p.nickname}</Link>: {VERDICTS[p.verdict]}
                    {p.better.length ? <p className="text-sm text-muted">Better suited: {p.better.join(", ")}</p> : null}
                  </li>
                ))}
              </ul>
            ) : <p className="text-muted">No plants are in this room.</p>}
          </section>
          {room.readings.length ? (
            <section className={card} aria-labelledby="readings">
              <h2 id="readings" className="mb-3 text-xl font-semibold">Recent readings</h2>
              <ul className="space-y-1">
                {room.readings.map((r) => (
                  <li key={r.id}>{when.format(r.takenAt)}: {LABELS.light[r.level]} ({SOURCES[r.source]}{r.lux === null ? "" : `, ${r.lux} lux`})</li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
      <p className="text-sm text-muted">
        Light changes through the day and the year, so measure around midday and check again in another season. Levels follow{" "}
        <a href="https://extension.umd.edu/resource/natural-lighting-indoor-plants" className={link} rel="noreferrer">University of Maryland Extension</a>.
      </p>
    </div>
  );
}
