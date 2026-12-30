import Link from "next/link";
import { taskAction } from "@/app/schedule/actions";
import { button, link } from "@/components/ui/styles";

export const formatDay = (day: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(day));

type Props = { taskId: string; title: string; detail: string; plant?: { id: string; name: string }; act?: boolean; children?: React.ReactNode };

export function TaskRow({ taskId, title, detail, plant, act = true, children }: Props) {
  const name = plant ? `${title}: ${plant.name}` : title;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-line bg-surface p-3">
      <div>
        <p className="font-semibold">{title}{plant ? <>: <Link href={`/plants/${plant.id}`} className={link}>{plant.name}</Link></> : null}</p>
        <p className="text-sm text-muted">{detail}</p>
      </div>
      {act ? (
        <div className="flex flex-wrap gap-2">
          <form action={taskAction.bind(null, taskId, "done")}><button className={button.primary} aria-label={`Done: ${name}`}>Done</button></form>
          <form action={taskAction.bind(null, taskId, "snooze")}><button className={button.secondary} aria-label={`Tomorrow: ${name}`}>Tomorrow</button></form>
          <form action={taskAction.bind(null, taskId, "skip")}><button className={button.secondary} aria-label={`Skip: ${name}`}>Skip</button></form>
        </div>
      ) : null}
      {children}
    </li>
  );
}
