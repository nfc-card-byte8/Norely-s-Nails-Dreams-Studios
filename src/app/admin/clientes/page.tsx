import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, PageHeader } from "@/components/ui";
import { ROLES } from "@/features/admin/clientes/labels";
import { formatDate } from "@/features/admin/parse";
import { adminClient, pageRange, param } from "@/features/admin/server";
import { Badge, LINK, Pager, ROWS, SearchForm } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Clientes" };

export default async function ClientsPage({ searchParams }: PageProps<"/admin/clientes">) {
  const { db } = await adminClient();
  const params = await searchParams;
  const query = param(params, "q");
  const show = param(params, "ver");
  const { page, from, to } = pageRange(params);

  const request = db.rpc("search_profiles", { p_query: query }, { count: "exact" })
    .select("*").order("created_at", { ascending: false }).order("id").range(from, to);
  if (show === "alumnas") request.eq("has_access", true);
  if (show === "sin-acceso") request.eq("has_access", false).eq("role", "client");
  if (show === "equipo") request.in("role", ["admin", "support"]);
  const { data, count, error } = await request;
  if (error && error.code !== "PGRST103") throw error; // PGRST103: página más allá del final.
  const clients = data ?? [];

  return (
    <>
      <PageHeader title="Clientes" />
      <SearchForm
        action="/admin/clientes"
        query={query}
        label="Buscar por nombre, correo o teléfono"
        filters={[{
          name: "ver", label: "Ver", value: show,
          options: [["", "Todas las cuentas"], ["alumnas", "Alumnas con acceso"], ["sin-acceso", "Clientes sin acceso"], ["equipo", "Administración y soporte"]],
        }]}
      />
      {clients.length === 0 ? <p>No hay cuentas que coincidan.</p> : (
        <ul className={ROWS}>
          {clients.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <div className="min-w-52 flex-1">
                <Link href={`/admin/clientes/${c.id}`} className={LINK}>{c.full_name || c.email}</Link>
                <p className="break-words text-sm text-tinta-suave">{[c.full_name && c.email, c.phone, `Alta: ${formatDate(c.created_at)}`].filter(Boolean).join(". ")}</p>
              </div>
              {c.role !== "client" ? <Badge tone="negro">{ROLES[c.role]}</Badge>
                : c.has_access ? <Badge tone="oro">Alumna con acceso</Badge> : <Badge>Sin acceso</Badge>}
            </li>
          ))}
        </ul>
      )}
      <Pager path="/admin/clientes" params={{ q: query, ver: show }} page={page} total={count ?? 0} />
      <div className="mt-8"><ButtonLink href="/admin/clientes/nuevo" variant="linea">Añadir cliente</ButtonLink></div>
    </>
  );
}
