import type { Metadata } from "next";
import { Agenda } from "@/components/care/Agenda";
import { PageHeader } from "@/components/ui/PageHeader";
import { addDays } from "@/lib/care";
import { getAgenda } from "@/server/care";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Care Schedule" };

export default async function Page() {
  const user = await requireUser();
  const { today, tasks } = await getAgenda(user.id);
  const horizon = addDays(today, 30);
  return (
    <>
      <PageHeader title="Care Schedule" intro="What needs doing now and in the next 30 days." />
      <Agenda id="late" title="Overdue" tasks={tasks.filter((t) => t.due < today)} />
      <Agenda id="today" title="Today" tasks={tasks.filter((t) => t.due === today)} />
      <Agenda id="soon" title="Coming up" tasks={tasks.filter((t) => t.due > today && t.due <= horizon)} act={false} />
      {tasks.length === 0 ? <p>No tasks yet. Add a plant and its care appears here.</p>
        : tasks[0].due > today ? <p>Nothing is due today.</p> : null}
    </>
  );
}
