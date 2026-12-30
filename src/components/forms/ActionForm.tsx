"use client";

import { useActionState } from "react";
import { emptyState, type FormState } from "@/lib/forms";
import { shrinkPhotos } from "@/lib/shrink-photos";
import { button } from "@/components/ui/styles";
import { Field, type FieldSpec } from "./Field";

type Props = {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  fields: FieldSpec[];
  submit: string;
  variant?: keyof typeof button;
  children?: React.ReactNode;
};

/** An unticked box sends nothing, so after a submit a missing value means "off". */
const valueOf = (state: FormState, spec: FieldSpec) =>
  state.values && spec.type === "checkbox" ? (state.values[spec.name] ?? "off") : state.values?.[spec.name];

function grouped(fields: FieldSpec[]) {
  const runs: { group?: string; specs: FieldSpec[] }[] = [];
  for (const spec of fields) {
    const last = runs.at(-1);
    if (last && spec.group && last.group === spec.group) last.specs.push(spec);
    else runs.push({ group: spec.group, specs: [spec] });
  }
  return runs;
}

export function ActionForm({ action, fields, submit, variant = "primary", children }: Props) {
  const [state, run, pending] = useActionState(async (previous: FormState, data: FormData): Promise<FormState> => {
    const tooBig = await shrinkPhotos(data);
    if (tooBig) return { attempt: previous.attempt + 1, errors: { [tooBig]: "Photos can be at most 8 MB" } };
    return action(previous, data);
  }, emptyState);
  return (
    // Remounting on each attempt restores what was typed, selects included.
    <form key={state.attempt} action={run} className="space-y-4" noValidate>
      {state.message ? (
        <p role="status" className="rounded-control bg-sprout px-3 py-2 font-medium [overflow-wrap:anywhere]">{state.message}</p>
      ) : null}
      {state.errors?.form ? <p role="alert" className="font-medium text-danger">{state.errors.form}</p> : null}
      {grouped(fields).map(({ group, specs }) => {
        const inputs = specs.map((spec) => (
          <Field key={spec.name} spec={spec} value={valueOf(state, spec)} error={state.errors?.[spec.name]} />
        ));
        return group ? (
          <fieldset key={group} className="space-y-2">
            <legend className="mb-2 font-medium">{group}</legend>
            {inputs}
          </fieldset>
        ) : inputs;
      })}
      {children}
      <button type="submit" disabled={pending} className={button[variant]}>{pending ? "Working…" : submit}</button>
    </form>
  );
}
