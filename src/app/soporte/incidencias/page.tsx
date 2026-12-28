import type { Metadata } from "next";
import Link from "next/link";
import { Button, ButtonLink, EmptyState, Field, PageHeader } from "@/components/ui";
import { Select } from "@/features/soporte/fields";
import { categoryLabels, formatMoment, hasKey, priorityLabels, statusLabels } from "@/features/soporte/labels";
import { requireSupport } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Incidencias" };

const PAGE = 25;
const statusOptions = { ...statusLabels, all: "Todas" };

export default async function TicketsPage({ searchParams }: PageProps<"/soporte/incidencias">) {
  await requireSupport();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = hasKey(statusOptions, params.estado) ? params.estado : "";
  const priority = hasKey(priorityLabels, params.prioridad) ? params.prioridad : "";
  const page = Math.min(Math.max(Math.trunc(Number(params.pagina)) || 1, 1), 10_000);

  const supabase = await createClient();
  let query = supabase
    .from("support_tickets")
    .select("id, number, subject, category, status, priority, contact_name, contact_email, created_at")
    .order("created_at", { ascending: false })
    // Una fila de más dice si hay otra página.
    .range((page - 1) * PAGE, page * PAGE);
  if (status === "") query = query.neq("status", "resolved");
  else if (status !== "all") query = query.eq("status", status);
  if (priority) query = query.eq("priority", priority);
  if (q) query = query.ilike("search", `%${q.toLowerCase().replace(/[\\%_]/g, "\\$&")}%`);
  const { data, error } = await query;
  if (error) throw error;

  const tickets = data.slice(0, PAGE);
  const pageLink = (n: number) =>
    `/soporte/incidencias?${new URLSearchParams({ q, estado: status, prioridad: priority, pagina: String(n) })}`;

  return (
    <>
      <PageHeader title="Incidencias">
        <p>
          Llegan desde la página de <Link href="/ayuda" className="underline underline-offset-4">ayuda</Link>. Ahí puedes
          abrir una también tú.
        </p>
      </PageHeader>
      <form className="mb-10 grid items-end gap-4 sm:grid-cols-[2fr_1fr_1fr_auto]">
        <Field label="Buscar" name="q" type="search" defaultValue={q} placeholder="Número, asunto, nombre o correo" />
        <Select label="Estado" name="estado" options={statusOptions} empty="Sin resolver" defaultValue={status} />
        <Select label="Prioridad" name="prioridad" options={priorityLabels} empty="Cualquiera" defaultValue={priority} />
        <Button type="submit">Buscar</Button>
      </form>
      {tickets.length === 0 ? (
        <EmptyState title="No hay incidencias aquí">
          {q || status || priority ? "Prueba con otra búsqueda u otro estado." : "Cuando alguien pida ayuda, aparecerá en esta lista."}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-hueso-hondo border-y border-hueso-hondo">
          {tickets.map((ticket) => (
            <li key={ticket.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
              <div className="min-w-0">
                <Link href={`/soporte/incidencias/${ticket.id}`} className="break-words font-semibold underline-offset-4 hover:underline">
                  {ticket.number}. {ticket.subject}
                </Link>
                <p className="break-words text-sm text-tinta-suave">
                  {ticket.contact_name || ticket.contact_email || "Cuenta eliminada"}, {formatMoment(ticket.created_at)}.{" "}
                  {categoryLabels[ticket.category]}
                </p>
              </div>
              <p className="text-sm">
                {ticket.priority === "high" && <strong className="mr-4 text-lacre">Prioridad alta</strong>}
                {statusLabels[ticket.status]}
              </p>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || data.length > PAGE) && (
        <nav aria-label="Páginas" className="mt-8 flex gap-4">
          {page > 1 && <ButtonLink variant="linea" href={pageLink(page - 1)}>Más recientes</ButtonLink>}
          {data.length > PAGE && <ButtonLink variant="linea" href={pageLink(page + 1)}>Más antiguas</ButtonLink>}
        </nav>
      )}
    </>
  );
}
