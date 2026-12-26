export type FormState = {
  error?: string;
  fields?: Record<string, string[] | undefined>;
  /** Lo escrito, para no perderlo cuando hay un error. */
  values?: Record<string, string>;
  /** Mensaje cuando ha ido bien. */
  done?: string;
};

export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

/** Los textos del formulario, recortados. Los archivos y campos internos se ignoran. */
export function formValues(form: FormData) {
  const values: Record<string, string> = {};
  for (const [key, value] of form) {
    if (typeof value === "string" && !key.startsWith("$")) values[key] = value.trim();
  }
  return values;
}
