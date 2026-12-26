import type { ComponentProps } from "react";

const CONTROL = "w-full rounded-md border bg-hueso-claro px-3 py-2";

export function Area({
  label,
  name,
  error,
  ...props
}: ComponentProps<"textarea"> & { label: string; name: string; error?: string }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-semibold">{label}</label>
      <textarea
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-nota` : undefined}
        className={`${CONTROL} ${error ? "border-lacre" : "border-tinta-suave"}`}
        {...props}
      />
      {error && <p id={`${name}-nota`} className="mt-1.5 text-sm text-lacre">{error}</p>}
    </div>
  );
}

export function Select({
  label,
  name,
  options,
  empty,
  ...props
}: ComponentProps<"select"> & { label: string; name: string; options: Record<string, string>; empty?: string }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-semibold">{label}</label>
      <select id={name} name={name} className={`${CONTROL} min-h-11 border-tinta-suave`} {...props}>
        {empty && <option value="">{empty}</option>}
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>{text}</option>
        ))}
      </select>
    </div>
  );
}
