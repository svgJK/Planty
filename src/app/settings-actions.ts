"use server";

import { redirect } from "next/navigation";
import { taskType } from "@/db/schema";
import { formValues, parseForm, rejected, type FormState } from "@/lib/forms";
import { accountSchema, preferencesSchema } from "@/lib/validation";
import { saveAccount, savePreferences } from "@/server/preferences";
import { requireUser } from "@/server/session";

export async function preferencesAction(next: "stay" | "home", state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data: input, errors } = parseForm(preferencesSchema, data);
  if (!input) return rejected(state, data, errors);
  // An unticked box sends nothing, so "muted" is every type that was not ticked.
  const muted = taskType.enumValues.filter((type) => !data.has(`remind_${type}`));
  await savePreferences(user.id, input, muted);
  if (next === "home") redirect("/");
  return { attempt: state.attempt + 1, message: "Preferences saved.", values: formValues(data) };
}

export async function accountAction(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data: input, errors } = parseForm(accountSchema, data);
  if (!input) return rejected(state, data, errors);
  if ((await saveAccount(user.id, input)) === "handle_taken") return rejected(state, data, { handle: "That username is taken" });
  return { attempt: state.attempt + 1, message: "Account saved.", values: formValues(data) };
}
