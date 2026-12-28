export type FieldSpec = {
  name: string;
  label: string;
  type?: "text" | "search" | "email" | "password" | "number" | "date" | "textarea" | "select" | "checkbox" | "file";
  options?: { value: string; label: string }[];
  defaultValue?: string;
  required?: boolean;
  hint?: string;
  autoComplete?: string;
  accept?: string;
  minLength?: number;
  maxLength?: number;
  /** Consecutive fields with the same group are boxed under this heading. */
  group?: string;
};

const control = "w-full rounded-control border border-line bg-surface px-3 py-2.5 aria-[invalid=true]:border-danger";

export function Field({ spec, value, error }: { spec: FieldSpec; value?: string; error?: string }) {
  const { name, label, type = "text", options, hint, defaultValue } = spec;
  const { required, autoComplete, accept, minLength, maxLength } = spec;
  const rest = { required, autoComplete, accept, minLength, maxLength };
  const id = `field-${name}`;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const shared = { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy };
  const initial = value ?? defaultValue ?? "";

  if (type === "checkbox") {
    return (
      <label htmlFor={id} className="flex items-center gap-3">
        <input {...shared} type="checkbox" defaultChecked={initial === "on"} className="h-5 w-5 accent-leaf" />
        {label}
      </label>
    );
  }
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
        {!rest.required && type !== "select" && type !== "search" ? <span className="font-normal text-muted"> (optional)</span> : null}
      </label>
      {type === "textarea" ? (
        <textarea {...shared} defaultValue={initial} required={rest.required} maxLength={rest.maxLength} rows={4} className={control} />
      ) : type === "select" ? (
        <select {...shared} defaultValue={initial} required={rest.required} className={control}>
          {options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input
          {...shared}
          {...rest}
          type={type}
          inputMode={type === "number" ? "decimal" : undefined}
          step={type === "number" ? "any" : undefined}
          defaultValue={type === "file" || type === "password" ? undefined : initial}
          className={control}
        />
      )}
      {hint ? <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p> : null}
      {error ? <p id={`${id}-error`} className="mt-1 text-sm font-medium text-danger">{error}</p> : null}
    </div>
  );
}
