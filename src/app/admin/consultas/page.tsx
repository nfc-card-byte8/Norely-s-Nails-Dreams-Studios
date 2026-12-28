import type { Metadata } from "next";
import { SubmitButton } from "@/components/submit-button";
import { PageHeader } from "@/components/ui";
import { deleteRequest, setHandled } from "@/features/admin/consultas/actions";
import { ConfirmButton } from "@/features/admin/form";
import { formatDate } from "@/features/admin/parse";
import { adminClient, pageRange, param } from "@/features/admin/server";
import { LINK, Pager, ROWS } from "@/features/admin/ui";
import Link from "next/link";

export const metadata: Metadata = { title: "Consultas" };

export default async function RequestsPage({ searchParams }: PageProps<"/admin/consultas">) {
  const { db } = await adminClient();
  const params = await searchParams;
  const handled = param(params, "ver") === "atendidas";
  const { page, from, to } = pageRange(params);
  const request = db.from("contact_requests").select("*, courses(title)", { count: "exact" })
    .order("created_at", { ascending: !handled }).order("id").range(from, to);
  const { data, count, error } = await (handled ? request.not("handled_at", "is", null) : request.is("handled_at", null));
  if (error && error.code !== "PGRST103") throw error;
  const requests = data ?? [];
  return (
    <>
      <PageHeader title="Consultas"><p>Lo que escriben desde el formulario de contacto de la web.</p></PageHeader>
      <nav aria-label="Filtro de consultas" className="mb-8 flex gap-6">
        <Link href="/admin/consultas" aria-current={handled ? undefined : "page"} className={`${LINK} aria-[current]:text-negro aria-[current]:no-underline`}>Sin atender</Link>
        <Link href="/admin/consultas?ver=atendidas" aria-current={handled ? "page" : undefined} className={`${LINK} aria-[current]:text-negro aria-[current]:no-underline`}>Atendidas</Link>
      </nav>
      {requests.length === 0 ? <p>{handled ? "Todavía no hay consultas atendidas." : "No hay consultas sin atender."}</p> : (
        <ul className={ROWS}>
          {requests.map((r) => (
            <li key={r.id} className="max-w-3xl py-6">
              <h2 className="text-titular-s">{r.name}</h2>
              <p className="text-sm text-tinta-suave">{formatDate(r.created_at)}{r.courses && `. Sobre ${r.courses.title}`}</p>
              <p className="mt-3 whitespace-pre-line break-words">{r.message}</p>
              <p className="mt-3 flex flex-wrap gap-x-6">
                <a href={`mailto:${encodeURIComponent(r.email)}`} className={LINK}>{r.email}</a>
                {r.phone && <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className={LINK}>{r.phone}</a>}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-5">
                <form action={setHandled.bind(null, r.id, !handled)}>
                  <SubmitButton variant="linea" pending="Guardando…">{handled ? "Volver a sin atender" : "Marcar como atendida"}</SubmitButton>
                </form>
                <ConfirmButton action={deleteRequest.bind(null, r.id)} trigger="Eliminar" triggerLabel={`Eliminar consulta de ${r.name}`} title={`¿Eliminar la consulta de ${r.name}?`} confirm="Eliminar">
                  <p>No se puede deshacer.</p>
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pager path="/admin/consultas" params={{ ver: handled ? "atendidas" : "" }} page={page} total={count ?? 0} />
    </>
  );
}
