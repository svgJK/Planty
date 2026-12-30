import Link from "next/link";
import { deleteRoomAction, roomAction } from "@/app/plants/actions";
import { ActionForm } from "@/components/forms/ActionForm";
import type { FieldSpec } from "@/components/forms/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { LABELS, optionsFor } from "@/lib/labels";
import { fromCelsius, tempUnit, type Units } from "@/lib/units";
import { getPreferences } from "@/server/preferences";
import { listRooms } from "@/server/rooms";
import { requireUser } from "@/server/session";

export const metadata = { title: "Rooms" };
type Room = Awaited<ReturnType<typeof listRooms>>[number];

function fields(units: Units, room?: Room): FieldSpec[] {
  return [
    { name: "name", label: "Room name", required: true, maxLength: 60, defaultValue: room?.name ?? "" },
    { name: "placement", label: "Where is it", type: "select", options: optionsFor("placement"), defaultValue: room?.placement ?? "indoor" },
    { name: "light", label: "Light", type: "select", options: [{ value: "", label: "Not sure" }, ...optionsFor("light")], defaultValue: room?.light ?? "", hint: "Your own judgement. It is not a measurement." },
    { name: "humidity", label: "Humidity (%)", type: "number", defaultValue: room?.humidity?.toString() ?? "" },
    { name: "temperature", label: `Usual temperature (${tempUnit(units)})`, type: "number", defaultValue: room?.temperatureC == null ? "" : String(fromCelsius(room.temperatureC, units)) },
  ];
}

export default async function Page() {
  const user = await requireUser();
  const [{ units }, rooms] = await Promise.all([getPreferences(user.id), listRooms(user.id)]);
  return (
    <>
      <p className="mb-4"><Link href="/plants" className={link}>All plants</Link></p>
      <PageHeader title="Rooms" intro="Where your plants live. Light and temperature will shape care advice." />
      <div className="max-w-md space-y-6">
        {rooms.length ? (
          <ul className="space-y-4">
            {rooms.map((room) => (
              <li key={room.id} className={card}>
                <h2 className="text-xl font-semibold break-words">{room.name}</h2>
                <p className="text-muted">
                  {LABELS.placement[room.placement]}. {room.light ? LABELS.light[room.light] : "Light not set"}. {Number(room.plantCount)} {Number(room.plantCount) === 1 ? "plant" : "plants"}.
                </p>
                <p className="mt-2"><Link href={`/light?room=${room.id}`} className={link}>Measure light</Link></p>
                <details className="mt-3">
                  <summary className={`cursor-pointer ${link}`}>Change or delete</summary>
                  <div className="mt-4">
                    <ActionForm action={roomAction.bind(null, room.id)} fields={fields(units, room)} submit="Save room" />
                    <form action={deleteRoomAction.bind(null, room.id)} className="mt-4">
                      <button className={button.danger}>Delete room</button>
                      <p className="mt-1 text-sm text-muted">Plants in it are kept.</p>
                    </form>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        ) : <p>No rooms yet.</p>}
        <section className={card}>
          <h2 className="mb-4 text-xl font-semibold">Add a room</h2>
          <ActionForm action={roomAction.bind(null, null)} fields={fields(units)} submit="Add room" />
        </section>
      </div>
    </>
  );
}
