import { addScheduleAction, scheduleAction, soilAction } from "@/app/schedule/actions";
import { assignAction } from "@/app/share/actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { button, card } from "@/components/ui/styles";
import { LABELS, optionsFor } from "@/lib/labels";
import type { Units } from "@/lib/units";
import { can } from "@/server/access";
import type { getPlantCare } from "@/server/care";
import { SpeciesFacts } from "./SpeciesFacts";
import { formatDay, TaskRow } from "./TaskRow";

type Care = NonNullable<Awaited<ReturnType<typeof getPlantCare>>>;
const OUTCOME = { done: "Done", skipped: "Skipped", missed: "Missed" };

type Props = { plantId: string; care: Care; units: Units; people: { id: string; name: string }[] };

export function CarePanel({ plantId, care, units, people }: Props) {
  const { estimate, schedules, history, species, today } = care;
  const mayCare = can(care.role, "care");
  const mayEdit = can(care.role, "edit");
  return (
    <>
      <section className={card} aria-labelledby="care">
        <h2 id="care" className="mb-2 text-xl font-semibold">Care</h2>
        <p>Check the soil about every <strong>{estimate.days} days</strong>. Water only if it is as dry as this plant likes.</p>
        {estimate.reasons.length ? (
          <ul className="mt-2 list-disc pl-5 text-sm">
            {estimate.reasons.map((r) => <li key={r.label}>{r.label}: check {r.effect}</li>)}
          </ul>
        ) : null}
        {estimate.missing.length ? <p className="mt-2 text-sm text-muted">A better estimate needs: {estimate.missing.join(", ")}.</p> : null}
        {mayCare ? (
          <div className="mt-4">
            <p className="mb-2 font-medium">How is the soil right now?</p>
            <div className="flex flex-wrap gap-2">
              {(["dry", "moist", "wet"] as const).map((c) => (
                <form key={c} action={soilAction.bind(null, plantId, c)}><button className={button.secondary}>{c[0].toUpperCase() + c.slice(1)}</button></form>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section className={card} aria-labelledby="tasks">
        <h2 id="tasks" className="mb-3 text-xl font-semibold">Tasks</h2>
        <ul className="space-y-2">
          {schedules.filter((s) => s.task).map((s) => (
            <TaskRow key={s.task!.id} taskId={s.task!.id} title={s.title} act={mayCare && s.task!.due <= today}
              detail={`${s.task!.due < today ? "Overdue since" : "Due"} ${formatDay(s.task!.due)}. Every ${s.interval} days.`}>
              {mayEdit && people.length > 1 ? (
                <form action={assignAction.bind(null, plantId, s.task!.id)} className="flex w-full flex-wrap items-center gap-2">
                  <select key={s.task!.assigneeId ?? ""} name="assignee" defaultValue={s.task!.assigneeId ?? ""} aria-label={`Who does ${s.title}`}
                    className="rounded-control border border-line bg-surface px-3 py-2">
                    <option value="">Anyone</option>
                    {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <button className={button.secondary} aria-label={`Assign ${s.title}`}>Assign</button>
                </form>
              ) : null}
            </TaskRow>
          ))}
        </ul>
        {mayEdit ? (
          <details className="mt-4">
            <summary className="cursor-pointer font-semibold text-leaf">Change how often, or add a task</summary>
            <ul className="my-4 space-y-3">
              {schedules.map((s) => (
                <li key={s.id}>
                  <form action={scheduleAction.bind(null, s.id, true)} className="flex flex-wrap items-end gap-2">
                    <label className="grow">
                      <span className="mb-1 block font-medium">{s.title}: days between{s.enabled ? "" : " (off)"}</span>
                      <input name="everyDays" type="number" min={1} max={730} defaultValue={s.manual ?? ""} placeholder={`Planty: ${s.interval}`}
                        className="w-full rounded-control border border-line bg-surface px-3 py-2.5" />
                    </label>
                    <button className={button.secondary} aria-label={`Save ${s.title}`}>{s.enabled ? "Save" : "Turn on"}</button>
                    {s.enabled ? <button formAction={scheduleAction.bind(null, s.id, false)} className={button.secondary} aria-label={`Turn off ${s.title}`}>Turn off</button> : null}
                  </form>
                </li>
              ))}
            </ul>
            <ActionForm action={addScheduleAction.bind(null, plantId)} submit="Add task" variant="secondary" fields={[
              { name: "type", label: "Task", type: "select", defaultValue: "mist", options: optionsFor("taskType").filter((o) => o.value !== "water" && o.value !== "soil_check") },
              { name: "title", label: "Name (for a custom task)", maxLength: 80 },
              { name: "everyDays", label: "Every how many days", type: "number", required: true },
            ]} />
          </details>
        ) : null}
        <h3 className="mt-5 mb-2 font-semibold">History</h3>
        {history.length ? (
          <ul className="space-y-1 text-sm">
            {history.map((h) => <li key={h.id}>{formatDay(h.day)}: {LABELS.taskType[h.type]}, {OUTCOME[h.outcome].toLowerCase()}</li>)}
          </ul>
        ) : <p className="text-sm text-muted">Nothing yet.</p>}
      </section>

      <section className={card} aria-labelledby="needs">
        <h2 id="needs" className="mb-3 text-xl font-semibold">What this plant needs</h2>
        {species ? <SpeciesFacts species={species} units={units} />
          : <p className="text-muted">This plant is not linked to the catalogue, so its needs and pet safety are unknown. Edit the plant and choose its type.</p>}
      </section>
    </>
  );
}
