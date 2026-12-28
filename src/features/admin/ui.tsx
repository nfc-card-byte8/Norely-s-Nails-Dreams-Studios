import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import { PAGE_SIZE } from "./server";

export const LINK = "font-semibold text-oro-hondo underline underline-offset-4";
export const ROWS = "divide-y divide-hueso-hondo border-y border-hueso-hondo";

/** El camino hasta esta página: Cursos / Manicura / Nivel 1. */
export function Trail({ items }: { items: { href: string; label: string }[] }) {
  return (
    <nav aria-label="Estás en" className="mb-4">
      <ol className="flex flex-wrap gap-x-2">
        {items.map(({ href, label }) => (
          <li key={href} className="flex gap-x-2">
            <Link href={href} className={LINK}>{label}</Link>
            <span aria-hidden>/</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Section({ title, children, intro }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="text-titular-s">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-tinta-suave">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Badge({ children, tone = "suave" }: { children: ReactNode; tone?: "oro" | "negro" | "suave" | "lacre" }) {
  const tones = {
    oro: "border border-oro bg-oro/15",
    negro: "border border-negro",
    suave: "border border-hueso-hondo text-tinta-suave",
    lacre: "border border-lacre text-lacre",
  };
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-sm ${tones[tone]}`}>{children}</span>;
}

export function Visibility({ published }: { published: boolean }) {
  return published ? <Badge tone="oro">Publicado</Badge> : <Badge>Oculto</Badge>;
}

type Filter = { name: string; label: string; value: string; options: [value: string, label: string][] };

/** Buscador con filtros. Va en la dirección, así que se puede guardar o compartir. */
export function SearchForm({ action, query, label, filters = [] }: { action: string; query: string; label: string; filters?: Filter[] }) {
  return (
    <form action={action} role="search" className="mb-8 flex flex-wrap items-end gap-3">
      <div className="min-w-60 flex-1">
        <label htmlFor="q" className="mb-1.5 block font-semibold">{label}</label>
        <input id="q" name="q" type="search" defaultValue={query} className="min-h-11 w-full rounded-md border border-campo bg-hueso-claro px-3 py-2" />
      </div>
      {filters.map((f) => (
        <div key={f.name}>
          <label htmlFor={f.name} className="mb-1.5 block font-semibold">{f.label}</label>
          <select key={f.value} id={f.name} name={f.name} defaultValue={f.value} className="min-h-11 rounded-md border border-campo bg-hueso-claro px-3 py-2">
            {f.options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </div>
      ))}
      <Button type="submit">Buscar</Button>
    </form>
  );
}

/** Enlaces a la página anterior y siguiente, conservando la búsqueda. */
export function Pager({ path, params, page, total }: { path: string; params: Record<string, string>; page: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages === 1) return null;
  const href = (n: number) => `${path}?${new URLSearchParams({ ...params, pagina: String(n) })}`;
  return (
    <nav aria-label="Páginas" className="mt-6 flex items-center gap-6">
      {page > 1 && <Link href={href(page - 1)} className={LINK}>Anterior</Link>}
      <span>Página {page} de {pages}</span>
      {page < pages && <Link href={href(page + 1)} className={LINK}>Siguiente</Link>}
    </nav>
  );
}
