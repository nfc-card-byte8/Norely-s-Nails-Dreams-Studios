import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { CandidateList, CertificateList } from "@/features/admin/certificados/lists";
import { adminClient, must, pageRange, param } from "@/features/admin/server";
import { Pager, SearchForm, Section } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Certificados" };

export default async function CertificatesPage({ searchParams }: PageProps<"/admin/certificados">) {
  const { db } = await adminClient();
  const params = await searchParams;
  const query = param(params, "q");
  const { page, from, to } = pageRange(params);
  const candidates = must(await db.rpc("certificate_candidates"));
  const { data, count, error } = await db.rpc("search_certificates", { p_query: query }, { count: "exact" })
    .select("*").order("issued_at", { ascending: false }).order("id").range(from, to);
  if (error && error.code !== "PGRST103") throw error;
  const certificates = data ?? [];
  return (
    <>
      <PageHeader title="Certificados" />
      <h2 className="mb-5 text-titular-s">Listos para generar</h2>
      {candidates.length > 0 ? <CandidateList candidates={candidates} />
        : <p className="max-w-2xl text-tinta-suave">Ninguna alumna tiene un certificado pendiente. Aparecerán aquí al aprobar todas las prácticas de un nivel.</p>}
      <Section title="Emitidos">
        <SearchForm action="/admin/certificados" query={query} label="Buscar por alumna, curso o código" />
        {certificates.length === 0 && <p>{query ? `Ningún certificado coincide con «${query}».` : "Todavía no has generado ninguno."}</p>}
        <CertificateList certificates={certificates} />
        <Pager path="/admin/certificados" params={{ q: query }} page={page} total={count ?? 0} />
      </Section>
    </>
  );
}
