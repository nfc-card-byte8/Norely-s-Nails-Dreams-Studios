import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { KINDS } from "@/features/admin/contenido/kinds";
import { adminClient, must, param } from "@/features/admin/server";
import { Badge, LINK, ROWS, SearchForm, Section, Visibility } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Buscar" };

export default async function SearchPage({ searchParams }: PageProps<"/admin/buscar">) {
  const { db } = await adminClient();
  const query = param(await searchParams, "q");
  const [content, clients] = query
    ? await Promise.all([
        db.rpc("search_content", { p_query: query }).then(must),
        db.rpc("search_profiles", { p_query: query }).select("id, full_name, email").order("full_name").limit(20).then(must),
      ])
    : [[], []];
  return (
    <>
      <PageHeader title="Buscar" />
      <SearchForm action="/admin/buscar" query={query} label="Buscar en todo el contenido y los clientes" />
      {query && content.length + clients.length === 0 && <p>Nada coincide con «{query}». Prueba con menos palabras.</p>}
      {clients.length > 0 && (
        <Section title="Clientes">
          <ul className={ROWS}>
            {clients.map((c) => (
              <li key={c.id} className="py-3">
                <Link href={`/admin/clientes/${c.id}`} className={LINK}>{c.full_name || c.email}</Link>
                <p className="text-sm text-tinta-suave">{c.email}</p>
              </li>
            ))}
          </ul>
          {clients.length === 20 && <p className="mt-3"><Link href={`/admin/clientes?q=${encodeURIComponent(query)}`} className={LINK}>Ver todos los clientes que coinciden</Link></p>}
        </Section>
      )}
      {content.length > 0 && (
        <Section title="Contenido" intro={content.length === 100 ? "Se muestran los 100 primeros. Añade otra palabra para afinar." : undefined}>
          <ul className={ROWS}>
            {content.map((c, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <div className="min-w-48 flex-1">
                  <Link href={`${KINDS[c.kind].path}/${c.id}`} className={LINK}>{c.title}</Link>
                  {c.context && <p className="text-sm text-tinta-suave">{c.context}</p>}
                </div>
                <Badge>{KINDS[c.kind].label}</Badge>
                <Visibility published={c.published} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
