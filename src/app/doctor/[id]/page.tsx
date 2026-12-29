import Link from "next/link";
import { notFound } from "next/navigation";
import { CASE_STATUS } from "@/components/care/CaseList";
import { formatDay } from "@/components/care/TaskRow";
import { ActionForm } from "@/components/forms/ActionForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { getCase } from "@/server/doctor";
import { getPreferences } from "@/server/preferences";
import { requireUser } from "@/server/session";
import { checkinAction, deleteCaseAction, resolveAction, stepAction } from "../actions";

export const metadata = { title: "Dr. Planty case" };

const TREND = { better: "Better", same: "About the same", worse: "Worse" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const found = await getCase(user.id, (await params).id);
  if (!found) notFound();
  const { diagnosis, nickname, findings, plan, steps, images, checkins } = found;
  const { timezone } = await getPreferences(user.id);
  const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: timezone });
  const resolved = diagnosis.status === "resolved";
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <p className="mb-4"><Link href="/doctor" className={link}>Dr. Planty</Link></p>
        <PageHeader title={nickname ? `What may be wrong with ${nickname}` : "What may be wrong"} intro={`${CASE_STATUS[diagnosis.status]}. Opened ${day.format(diagnosis.createdAt)}.`} />
        <p className="rounded-control bg-sprout px-3 py-2">
          {diagnosis.provider === "gemini"
            ? "Written by AI (Google Gemini). It can be wrong. Check the signs yourself before acting."
            : "From a fixed checklist, not AI. It only knows the signs you ticked."}
        </p>
      </div>

      {images.length ? (
        <ul className="grid grid-cols-3 gap-3">
          {images.map((id, n) => (
            // eslint-disable-next-line @next/next/no-img-element -- private, already resized
            <li key={id}><img src={`/api/images/${id}`} alt={`Case photo ${n + 1}`} className="aspect-square w-full rounded-control object-cover" /></li>
          ))}
        </ul>
      ) : null}

      <ol className="space-y-4">
        {findings.map((f) => (
          <li key={f.id} className={card}>
            <h2 className="text-xl font-semibold">{f.condition}</h2>
            <p className="mb-3 text-sm text-muted">Confidence: {f.confidence}</p>
            {f.needsExpert ? <p className="mb-3 font-semibold text-danger">Ask a local nursery or plant expert to look at this.</p> : null}
            <dl className="space-y-2">
              {([["Why", f.evidence], ["Likely cause", f.causes], ["Next", f.nextSteps]] as const).map(([term, text]) => (
                <div key={term}><dt className="text-sm text-muted">{term}</dt><dd className="break-words">{text}</dd></div>
              ))}
            </dl>
          </li>
        ))}
      </ol>

      <section className={card} aria-labelledby="plan">
        <h2 id="plan" className="mb-3 text-xl font-semibold">Treatment plan</h2>
        <ol className="space-y-3">
          {steps.map((step) => (
            <li key={step.id} className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className={step.doneAt ? "break-words text-muted line-through" : "break-words"}>{step.instruction}</p>
                <p className="text-sm text-muted">{step.doneAt ? "Done" : step.dueOn ? `From ${formatDay(step.dueOn)}` : null}</p>
              </div>
              <form action={stepAction.bind(null, step.id)}>
                <button className={button.secondary} aria-label={`${step.doneAt ? "Undo" : "Done"}: ${step.instruction}`}>{step.doneAt ? "Undo" : "Done"}</button>
              </form>
            </li>
          ))}
        </ol>
        {plan?.prevention ? <><h3 className="mt-5 font-semibold">To stop it coming back</h3><p className="break-words">{plan.prevention}</p></> : null}
      </section>

      <section className={card} aria-labelledby="followup">
        <h2 id="followup" className="mb-3 text-xl font-semibold">Follow-up</h2>
        {!resolved ? (
          <>
            {plan?.followUpEveryDays ? <p className="mb-3">Look again every {plan.followUpEveryDays} days and note what changed.</p> : null}
            <ActionForm action={checkinAction.bind(null, diagnosis.id)} submit="Save check-in" variant="secondary" fields={[
              { name: "trend", label: "How does it look?", type: "select", required: true,
                options: [{ value: "", label: "Choose" }, ...Object.entries(TREND).map(([value, label]) => ({ value, label }))] },
              { name: "note", label: "Note", type: "textarea", maxLength: 500 },
            ]} />
          </>
        ) : null}
        {checkins.length ? (
          <ul className="mt-4 space-y-2">
            {checkins.map((c) => <li key={c.id} className="break-words">{day.format(c.createdAt)}: {TREND[c.trend]}{c.note ? `. ${c.note}` : ""}</li>)}
          </ul>
        ) : null}
        <form action={resolveAction.bind(null, diagnosis.id, !resolved)} className="mt-4">
          <button className={button.primary}>{resolved ? "Reopen case" : "Mark as resolved"}</button>
        </form>
      </section>

      <section className={card} aria-labelledby="notes">
        <h2 id="notes" className="mb-2 text-xl font-semibold">What you reported</h2>
        <p className="whitespace-pre-wrap break-words">{diagnosis.symptoms}</p>
      </section>

      <details>
        <summary className="cursor-pointer font-semibold text-danger">Delete this case</summary>
        <p className="my-2">This removes the case and its photos from Planty. It cannot be undone.</p>
        <form action={deleteCaseAction.bind(null, diagnosis.id)}><button className={button.danger}>Delete case</button></form>
      </details>
    </div>
  );
}
