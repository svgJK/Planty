"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { parseForm, rejected, type FormState } from "@/lib/forms";
import { LABELS } from "@/lib/labels";
import { addSchedule, completeTask, reportSoil, skipTask, snoozeTask, updateSchedule, type TaskKind } from "@/server/care";
import { requireUser } from "@/server/session";

const refresh = () => revalidatePath("/", "layout");

export async function taskAction(taskId: string, what: "done" | "skip" | "snooze") {
  const user = await requireUser();
  if (what === "done") await completeTask(user.id, taskId);
  else if (what === "skip") await skipTask(user.id, taskId);
  else await snoozeTask(user.id, taskId, 1);
  refresh();
}

export async function soilAction(plantId: string, condition: "dry" | "moist" | "wet") {
  const user = await requireUser();
  await reportSoil(user.id, plantId, condition);
  refresh();
}

const everyDays = z.coerce.number({ error: "Enter a number of days" }).int("Whole days only").min(1, "At least 1 day").max(730, "At most 730 days");
const newSchedule = z.object({
  type: z.enum(Object.keys(LABELS.taskType) as [TaskKind], { error: "Choose a task" }),
  title: z.string().trim().max(80, "Use at most 80 characters").optional(),
  everyDays,
}).refine((v) => v.type !== "custom" || Boolean(v.title), { path: ["title"], error: "Name your task" });

export async function addScheduleAction(plantId: string, state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data: input, errors } = parseForm(newSchedule, data);
  if (!input) return rejected(state, data, errors);
  if (!(await addSchedule(user.id, plantId, { ...input, title: input.title || null }))) {
    return rejected(state, data, { type: "This plant already has that task" });
  }
  refresh();
  return { attempt: state.attempt + 1, message: "Task added." };
}

/** Empty days means "use Planty's suggestion". */
export async function scheduleAction(scheduleId: string, enabled: boolean, data: FormData) {
  const user = await requireUser();
  const raw = String(data.get("everyDays") ?? "").trim();
  const parsed = everyDays.safeParse(raw);
  await updateSchedule(user.id, scheduleId, { everyDays: raw && parsed.success ? parsed.data : null, enabled });
  refresh();
}
