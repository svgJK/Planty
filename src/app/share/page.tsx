import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/forms/ActionForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { listCollections } from "@/server/collections";
import { requireUser } from "@/server/session";
import { listSharing, sharedPlants } from "@/server/sharing";
import { inviteAction, leaveAction, removeMemberAction, revokeAction, roleAction } from "./actions";

export const metadata: Metadata = { title: "Care Share" };

const ROLES = [
  { value: "viewer", label: "Viewer: can look" },
  { value: "caretaker", label: "Caretaker: can also do tasks and add journal notes" },
  { value: "editor", label: "Editor: can also change plants and assign tasks" },
];
const select = "rounded-control border border-line bg-surface px-3 py-2";

export default async function Page({ searchParams }: { searchParams: Promise<{ joined?: string }> }) {
  const user = await requireUser();
  const [{ members, joined, invitations }, shared, collections, params] = await Promise.all([
    listSharing(user.id), sharedPlants(user.id), listCollections(user.id), searchParams,
  ]);
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Care Share" intro="Let someone you trust see or look after your plants." />
      {params.joined ? <p role="status" className="rounded-control bg-sprout px-3 py-2 font-medium">You have joined. The shared tasks are in your care schedule.</p> : null}

      <section className={card} aria-labelledby="invite">
        <h2 id="invite" className="mb-3 text-xl font-semibold">Invite someone</h2>
        <ActionForm action={inviteAction} submit="Create invitation" fields={[
          { name: "email", label: "Their email", type: "email", required: true },
          { name: "collectionId", label: "What to share", type: "select", options: [
            { value: "all", label: "All my plants" },
            ...collections.filter((c) => !c.includesAllPlants).map((c) => ({ value: c.id, label: c.name })),
          ] },
          { name: "role", label: "What they can do", type: "select", options: ROLES, defaultValue: "caretaker" },
        ]} />
        <p className="mt-3 text-sm text-muted">To share only some plants, <Link href="/plants/collections" className={link}>make a collection</Link> first.</p>
      </section>

      {invitations.length ? (
        <section className={card} aria-labelledby="waiting">
          <h2 id="waiting" className="mb-3 text-xl font-semibold">Waiting for an answer</h2>
          <ul className="space-y-3">
            {invitations.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="break-all">{i.email}: {i.role} of {i.collectionName}</span>
                <form action={revokeAction.bind(null, i.id)}><button className="text-sm font-semibold text-danger underline">Withdraw {i.email}</button></form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {members.length ? (
        <section className={card} aria-labelledby="people">
          <h2 id="people" className="mb-3 text-xl font-semibold">People you share with</h2>
          <ul className="space-y-4">
            {members.map((m) => (
              <li key={`${m.collectionId}-${m.userId}`}>
                <p className="font-semibold break-all">{m.name} ({m.email})</p>
                <p className="mb-2 text-sm text-muted">{m.collectionName}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <form action={roleAction.bind(null, m.collectionId, m.userId)} className="flex gap-2">
                    <select key={m.role} name="role" defaultValue={m.role} aria-label={`Role for ${m.name}`} className={select}>
                      {ROLES.map((r) => <option key={r.value} value={r.value}>{r.value}</option>)}
                    </select>
                    <button className={button.secondary}>Change role</button>
                  </form>
                  <form action={removeMemberAction.bind(null, m.collectionId, m.userId)}><button className="text-sm font-semibold text-danger underline">Remove {m.name}</button></form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={card} aria-labelledby="with-you">
        <h2 id="with-you" className="mb-3 text-xl font-semibold">Shared with you</h2>
        {joined.length ? (
          <>
            <ul className="mb-4 space-y-1">
              {shared.map((p) => <li key={p.id}><Link href={`/plants/${p.id}`} className={link}>{p.nickname}</Link>, {p.ownerName}&apos;s ({p.role})</li>)}
            </ul>
            <ul className="space-y-2">
              {joined.map((j) => (
                <li key={j.collectionId} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{j.collectionName} from {j.ownerName}</span>
                  <form action={leaveAction.bind(null, j.collectionId)}><button className="text-sm font-semibold text-danger underline">Leave {j.collectionName}</button></form>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="text-muted">Nothing is shared with you.</p>}
      </section>
    </div>
  );
}
