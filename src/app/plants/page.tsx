import Link from "next/link";
import { PlantCard } from "@/components/plants/PlantCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, link } from "@/components/ui/styles";
import { listPlants } from "@/server/plants";
import { listRooms } from "@/server/rooms";
import { requireUser } from "@/server/session";

export const metadata = { title: "My Plants" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; room?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const roomId = typeof params.room === "string" ? params.room : "";
  const [plants, rooms] = await Promise.all([listPlants(user.id, { q, roomId }), listRooms(user.id)]);
  const filtering = Boolean(q || roomId);

  return (
    <>
      <PageHeader title="My Plants" intro="Every plant you own, with its photos, room and details." />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href="/plants/new" className={button.primary}>Add a plant</Link>
        <Link href="/plants/rooms" className={button.secondary}>Rooms</Link>
        <Link href="/plants/collections" className={button.secondary}>Collections</Link>
      </div>
      <form role="search" className="mb-8 flex flex-wrap items-end gap-3">
        <label className="grow">
          <span className="mb-1 block font-medium">Search by name</span>
          <input type="search" name="q" defaultValue={q} maxLength={120} className="w-full rounded-control border border-line bg-surface px-3 py-2.5" />
        </label>
        <label>
          <span className="mb-1 block font-medium">Room</span>
          <select name="room" defaultValue={roomId} className="rounded-control border border-line bg-surface px-3 py-2.5">
            <option value="">All rooms</option>
            {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        <button type="submit" className={button.secondary}>Search</button>
      </form>
      {plants.length ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {plants.map((p) => <li key={p.id}><PlantCard plant={p} /></li>)}
        </ul>
      ) : filtering ? (
        <p>No plants match. <Link href="/plants" className={link}>Show all plants</Link></p>
      ) : (
        <p>You have no plants yet. Add your first one to start its history.</p>
      )}
    </>
  );
}
