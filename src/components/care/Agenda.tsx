import type { AgendaTask } from "@/server/care";
import { formatDay, TaskRow } from "./TaskRow";

const late = (t: AgendaTask) => (t.daysLate ? `${t.daysLate} day${t.daysLate === 1 ? "" : "s"} late` : `Due ${formatDay(t.due)}`);

const detail = (t: AgendaTask) => [
  late(t),
  t.sharedBy ? `${t.sharedBy}'s plant` : null,
  t.assignee ? `For ${t.assignee}` : null,
].filter(Boolean).join(". ");

/** Tasks that can be acted on (due now) or only previewed (later). */
export function Agenda({ id, title, tasks, act = true }: { id: string; title: string; tasks: AgendaTask[]; act?: boolean }) {
  if (!tasks.length) return null;
  return (
    <section aria-labelledby={id} className="mb-8">
      <h2 id={id} className="mb-3 text-2xl font-bold">{title}</h2>
      <ul className="space-y-2">
        {tasks.map((t) => <TaskRow key={t.id} taskId={t.id} title={t.title} detail={detail(t)} plant={{ id: t.plantId, name: t.nickname }} act={act && t.canDo} />)}
      </ul>
    </section>
  );
}
