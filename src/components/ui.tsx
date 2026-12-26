import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-md px-5 py-2.5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

const VARIANTS = {
  /** Acción principal sobre hueso. */
  negro: "bg-negro text-oro-claro hover:bg-[#2a261d]",
  /** Acción principal sobre negro. */
  oro: "bg-oro text-negro hover:bg-oro-claro",
  /** Acción secundaria; hereda el color del fondo en que está. */
  linea: "border border-current hover:bg-oro/15",
  /** Acción que borra. */
  lacre: "bg-lacre text-hueso-claro hover:bg-[#6f1216]",
};

type Variant = { variant?: keyof typeof VARIANTS };

export function Button({ variant = "negro", className = "", ...props }: ComponentProps<"button"> & Variant) {
  return <button className={`${BUTTON} ${VARIANTS[variant]} ${className}`} {...props} />;
}

export function ButtonLink({ variant = "negro", className = "", ...props }: ComponentProps<typeof Link> & Variant) {
  return <Link className={`${BUTTON} ${VARIANTS[variant]} ${className}`} {...props} />;
}

export function Field({
  label,
  name,
  hint,
  error,
  ...props
}: ComponentProps<"input"> & { label: string; name: string; hint?: string; error?: string }) {
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${name}-nota` : undefined}
        className={`min-h-11 w-full rounded-md border bg-hueso-claro px-3 py-2 ${error ? "border-lacre" : "border-tinta-suave"}`}
        {...props}
      />
      {note && (
        <p id={`${name}-nota`} className={`mt-1.5 text-sm ${error ? "text-lacre" : "text-tinta-suave"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-md border px-4 py-3 ${tone === "error" ? "border-lacre text-lacre" : "border-oro bg-oro/15"}`}
    >
      {children}
    </p>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-10 max-w-2xl">
      <h1 className="text-titular-m">{title}</h1>
      {children && <div className="mt-3 text-lg text-tinta-suave">{children}</div>}
    </header>
  );
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="max-w-xl border-l-2 border-oro py-2 pl-6">
      <h2 className="text-titular-s">{title}</h2>
      <p className="mt-2 text-tinta-suave">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
