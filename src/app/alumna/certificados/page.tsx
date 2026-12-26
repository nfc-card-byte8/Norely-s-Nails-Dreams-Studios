import type { Metadata } from "next";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { longDate } from "@/features/alumna/dates";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Certificados" };

export default async function CertificatesPage() {
  const user = await requireRole(["client", "admin"], "/alumna/certificados");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("certificates")
    .select("id, title, student_name, code, issued_at, storage_path")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .order("issued_at", { ascending: false });
  if (error) throw error;

  return (
    <>
      <PageHeader title="Certificados" />
      {data.length === 0 ? (
        <EmptyState title="Todavía no tienes certificados" action={<ButtonLink href="/alumna/practicas">Ver mis prácticas</ButtonLink>}>
          La academia los emite cuando todas las prácticas de un nivel o de un curso están aprobadas.
        </EmptyState>
      ) : (
        <ul className="max-w-3xl divide-y divide-hueso-hondo border-y border-hueso-hondo">
          {data.map((certificate) => (
            <li key={certificate.id} className="flex flex-wrap items-center justify-between gap-5 py-6">
              <div>
                <h2 className="text-titular-s">{certificate.title}</h2>
                <p className="mt-1">A nombre de {certificate.student_name}</p>
                <p className="text-tinta-suave">Emitido el {longDate(certificate.issued_at)}. Código {certificate.code}</p>
              </div>
              {certificate.storage_path ? (
                // Es una descarga, no una página: con <Link> se pediría por adelantado.
                <a
                  href={`/alumna/certificados/${certificate.id}`}
                  className="inline-flex min-h-11 items-center rounded-md bg-negro px-5 py-2.5 font-semibold text-oro-claro hover:bg-[#2a261d]"
                >
                  Descargar PDF
                </a>
              ) : (
                <p className="text-tinta-suave">El PDF se está preparando</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
