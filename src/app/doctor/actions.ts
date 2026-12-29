"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SIGNS, type Sign } from "@/lib/checklist";
import { rejected, type FormState } from "@/lib/forms";
import { addCheckin, deleteCase, diagnose, MAX_CASE_PHOTOS, setResolved, toggleStep, type CaseResult } from "@/server/doctor";
import { InvalidImage, MAX_UPLOAD_BYTES } from "@/server/images";
import { requireUser } from "@/server/session";

const PROBLEMS: Record<Exclude<CaseResult["status"], "ok">, string> = {
  no_plant: "Choose a plant from the list.",
  limit: "You have used today's 10 AI checks. Untick AI to use the checklist, or try tomorrow.",
  busy: "The AI service is busy or has reached its limit. Try again, or untick AI to use the checklist.",
  failed: "The AI service could not answer. Try again, or untick AI to use the checklist.",
  not_a_plant: "That does not look like a plant. Add a clear photo of the plant or describe it.",
  nothing: "Tick at least one sign. With AI you can also just describe the problem or add a photo.",
};

export async function diagnoseAction(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const fail = (field: string, message: string) => rejected(state, data, { [field]: message });
  const photos: Buffer[] = [];
  for (let n = 1; n <= MAX_CASE_PHOTOS; n++) {
    const file = data.get(`photo${n}`);
    if (!(file instanceof File) || file.size === 0) continue;
    if (file.size > MAX_UPLOAD_BYTES) return fail(`photo${n}`, "Photos can be at most 8 MB");
    photos.push(Buffer.from(await file.arrayBuffer()));
  }
  const soil = String(data.get("soil"));
  let result;
  try {
    result = await diagnose(user.id, {
      plantId: String(data.get("plantId") || "") || null,
      signs: (Object.keys(SIGNS) as Sign[]).filter((sign) => data.get(sign) === "on"),
      soil: soil === "dry" || soil === "moist" || soil === "wet" ? soil : null,
      description: String(data.get("description") ?? "").slice(0, 1500),
      useAi: data.get("useAi") === "on",
      photos,
    });
  } catch (error) {
    if (error instanceof InvalidImage) return fail("photo1", error.message);
    throw error;
  }
  if (result.status !== "ok") return fail("form", PROBLEMS[result.status]);
  redirect(`/doctor/${result.id}`);
}

const refresh = () => revalidatePath("/doctor", "layout");

export async function stepAction(stepId: string) {
  await toggleStep((await requireUser()).id, stepId);
  refresh();
}

export async function checkinAction(caseId: string, state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const trend = String(data.get("trend"));
  if (trend !== "better" && trend !== "same" && trend !== "worse") return rejected(state, data, { trend: "Choose how it looks" });
  await addCheckin(user.id, caseId, trend, String(data.get("note") ?? ""));
  refresh();
  return { attempt: state.attempt + 1, message: "Check-in saved." };
}

export async function resolveAction(caseId: string, resolved: boolean) {
  await setResolved((await requireUser()).id, caseId, resolved);
  refresh();
}

export async function deleteCaseAction(caseId: string) {
  await deleteCase((await requireUser()).id, caseId);
  redirect("/doctor");
}
