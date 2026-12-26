import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { adminClient } from "@/features/admin/server";
import { LINK, ROWS, SearchForm } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Administración" };

export default async function AdminPage() {
  const { db } = await adminClient();
  const count = { count: "exact", head: true } as const;
  const rows = await Promise.all([
    { label: "Prácticas por valorar", href: "/admin/entregas", query: db.from("practice_submissions").select("*", count).eq("status", "submitted") },
    { label: "Certificados listos para generar", href: "/admin/certificados", query: db.rpc("certificate_candidates", {}, count) },
    { label: "Pedidos por preparar", href: "/admin/pedidos", query: db.from("orders").select("*", count).eq("status", "paid") },
    { label: "Consultas sin atender", href: "/admin/consultas", query: db.from("contact_requests").select("*", count).is("handled_at", null) },
    { label: "Clientes registrados", href: "/admin/clientes", query: db.from("profiles").select("*", count).eq("role", "client") },
    { label: "Cursos publicados", href: "/admin/cursos", query: db.from("courses").select("*", count).eq("published", true) },
  ].map(async ({ query, ...row }) => {
    const { count: total, error } = await query;
    if (error) throw error;
    return { ...row, total };
  }));
  return (
    <>
      <PageHeader title="Administración" />
      <div className="max-w-2xl">
        <SearchForm action="/admin/buscar" query="" label="Buscar contenido o clientes" />
        <dl className={ROWS}>
          {rows.map(({ label, href, total }) => (
            <div key={href} className="flex items-baseline justify-between py-4">
              <dt><Link href={href} className={LINK}>{label}</Link></dt>
              <dd className="text-xl tabular-nums">{total}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
