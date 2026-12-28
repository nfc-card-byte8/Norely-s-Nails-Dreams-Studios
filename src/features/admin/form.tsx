"use client";

import { createContext, useActionState, useContext, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Button, Field, Notice } from "@/components/ui";
import type { FormAction, FormState } from "./form-state";

const State = createContext<FormState>({});

type FormProps = {
  action: FormAction;
  submit: string;
  pending?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  className?: string;
  children?: ReactNode;
};

/** Formulario de una acción de servidor: enseña errores, conserva lo escrito y confirma al guardar. */
export function ActionForm({ action, submit, pending = "Guardando…", variant, className = "space-y-5", children }: FormProps) {
  const [state, formAction] = useActionState(action, {});
  return (
    <State value={state}>
      <form action={formAction} noValidate className={className}>
        {children}
        {state.error && <Notice tone="error">{state.error}</Notice>}
        {state.done && <Notice>{state.done}</Notice>}
        <div>
          <SubmitButton pending={pending} variant={variant}>{submit}</SubmitButton>
        </div>
      </form>
    </State>
  );
}

function useField(name: string, defaultValue?: string | number | null) {
  const { values, fields } = useContext(State);
  return { id: `${name}${useId()}`, value: values?.[name] ?? String(defaultValue ?? ""), error: fields?.[name]?.[0] };
}

type Common = { label: string; name: string; hint?: string; defaultValue?: string | number | null };

export function TextField({ defaultValue, ...props }: Common & Omit<ComponentProps<"input">, "defaultValue">) {
  const { id, value, error } = useField(props.name, defaultValue);
  return <Field {...props} id={id} defaultValue={value} error={error} />;
}

const BOX = "w-full rounded-md border bg-hueso-claro px-3 py-2";

function Wrapped({ id, label, note, error, children }: { id: string; label: string; note?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children}
      {(error ?? note) && (
        <p id={`${id}-nota`} className={`mt-1.5 text-sm ${error ? "text-lacre" : "text-tinta-suave"}`}>{error ?? note}</p>
      )}
    </div>
  );
}

export function TextArea({ label, name, hint, defaultValue, rows = 4 }: Common & { rows?: number }) {
  const { id, value, error } = useField(name, defaultValue);
  return (
    <Wrapped id={id} label={label} note={hint} error={error}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        defaultValue={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-nota` : undefined}
        className={`${BOX} ${error ? "border-lacre" : "border-campo"}`}
      />
    </Wrapped>
  );
}

export function SelectField({ label, name, hint, defaultValue, children }: Common & { children: ReactNode }) {
  const { id, value, error } = useField(name, defaultValue);
  return (
    <Wrapped id={id} label={label} note={hint} error={error}>
      {/* La clave lo monta de nuevo: un select no recoge un defaultValue distinto. */}
      <select
        key={value}
        id={id}
        name={name}
        defaultValue={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-nota` : undefined}
        className={`${BOX} min-h-11 ${error ? "border-lacre" : "border-campo"}`}
      >
        {children}
      </select>
    </Wrapped>
  );
}

export function CheckField({ label, name, hint, defaultChecked }: { label: string; name: string; hint?: string; defaultChecked?: boolean }) {
  const { values } = useContext(State);
  const id = useId();
  return (
    <div>
      <label className="inline-flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          name={name}
          defaultChecked={values ? values[name] === "on" : defaultChecked}
          aria-describedby={hint ? id : undefined}
          className="size-5 accent-oro-hondo"
        />
        {label}
      </label>
      {hint && <p id={id} className="text-sm text-tinta-suave">{hint}</p>}
    </div>
  );
}

export function RadioField({ legend, name, options, defaultValue }: { legend: string; name: string; options: [value: string, label: string][]; defaultValue?: string }) {
  const { value, error } = useField(name, defaultValue);
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-x-6">
        {options.map(([option, label]) => (
          <label key={option} className="inline-flex min-h-11 items-center gap-2.5">
            <input type="radio" name={name} value={option} defaultChecked={value === option} className="size-5 accent-oro-hondo" />
            {label}
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-sm text-lacre">{error}</p>}
    </fieldset>
  );
}

type ConfirmProps = {
  action: FormAction;
  /** Texto del botón que abre el aviso. */
  trigger: string;
  /** Nombre accesible del botón cuando el texto solo no basta («Eliminar» en una lista). */
  triggerLabel?: string;
  title: string;
  confirm: string;
  pending?: string;
  variant?: "lacre" | "negro";
  children?: ReactNode;
};

/** Botón que pide confirmación antes de una acción difícil de deshacer. */
export function ConfirmButton({ action, trigger, triggerLabel, title, confirm, pending = "Un momento…", variant = "lacre", children }: ConfirmProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [state, formAction] = useActionState<FormState, FormData>(async (previous, form) => {
    const result = await action(previous, form);
    if (!result?.error) dialog.current?.close();
    return result ?? {};
  }, {});
  return (
    <>
      <button
        type="button"
        aria-label={triggerLabel}
        onClick={() => dialog.current?.showModal()}
        className={`min-h-11 px-1 font-semibold underline underline-offset-4 ${variant === "lacre" ? "text-lacre" : "text-oro-hondo"}`}
      >
        {trigger}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        className="m-auto w-[min(32rem,calc(100%-2.5rem))] rounded-md border border-hueso-hondo bg-hueso p-7 text-negro backdrop:bg-negro/50"
      >
        <h2 id={id} className="text-titular-s">{title}</h2>
        <div className="mt-3 space-y-3">{children}</div>
        <form action={formAction} className="mt-6 space-y-4">
          {state.error && <Notice tone="error">{state.error}</Notice>}
          <div className="flex flex-wrap gap-3">
            <SubmitButton variant={variant} pending={pending}>{confirm}</SubmitButton>
            <Button type="button" variant="linea" onClick={() => dialog.current?.close()}>Cancelar</Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
