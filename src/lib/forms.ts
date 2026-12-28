import type { z } from "zod";

export type FormState = {
  attempt: number;
  errors?: Record<string, string>;
  message?: string;
  /** What was typed, so a rejected form is not wiped. */
  values?: Record<string, string>;
};
export const emptyState: FormState = { attempt: 0 };

export function formValues(data: FormData) {
  const values: Record<string, string> = {};
  for (const [key, value] of data.entries()) if (typeof value === "string" && !key.startsWith("$")) values[key] = value;
  return values;
}

export function rejected(previous: FormState, data: FormData, errors: Record<string, string>): FormState {
  return { attempt: previous.attempt + 1, errors, values: formValues(data) };
}

export function parseForm<T extends z.ZodType>(schema: T, data: FormData) {
  const result = schema.safeParse(formValues(data));
  if (result.success) return { data: result.data as z.output<T>, errors: null };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return { data: null, errors };
}
