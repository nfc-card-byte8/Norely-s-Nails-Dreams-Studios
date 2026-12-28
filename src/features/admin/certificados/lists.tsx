import Link from "next/link";
import type { Database } from "@/lib/supabase/database.types";
import { ActionForm, ConfirmButton, TextField } from "../form";
import { formatDate } from "../parse";
import { adminClient } from "../server";
import { signedUrls } from "../signed-urls";
import { Badge, LINK, ROWS } from "../ui";
import { issueCertificate, retryPdf, revokeCertificate } from "./actions";

type Candidate = Database["public"]["Functions"]["certificate_candidates"]["Returns"][number];
type Certificate = Database["public"]["Tables"]["certificates"]["Row"];

/** Alumnas con todo aprobado, cada una con el botón para generar su certificado. */
export function CandidateList({ candidates }: { candidates: Candidate[] }) {
  return (
    <ul className="space-y-5">
      {candidates.map((c) => (
        <li key={`${c.user_id}${c.level_id ?? c.course_id}`} className="max-w-2xl border-l border-oro py-1 pl-6">
          <h3 className="text-titular-s">{c.title}</h3>
          <p className="mb-4 mt-1 text-tinta-suave">
            <Link href={`/admin/clientes/${c.user_id}`} className={LINK}>{c.student_name || c.email}</Link> tiene todas las prácticas aprobadas.
          </p>
          <ActionForm
            action={issueCertificate.bind(null, c.user_id, c.level_id ? "level" : "course", c.level_id ?? c.course_id)}
            submit="Generar certificado"
            pending="Generando…"
            className="space-y-4"
          >
            <TextField label="Nombre en el certificado" name="student_name" autoComplete="off" defaultValue={c.student_name} />
          </ActionForm>
        </li>
      ))}
    </ul>
  );
}

export async function CertificateList({ certificates }: { certificates: Certificate[] }) {
  if (certificates.length === 0) return null;
  const { db } = await adminClient();
  const urls = await signedUrls(db, "certificates", certificates.map((c) => c.storage_path));
  return (
    <ul className={`mt-8 ${ROWS}`}>
      {certificates.map((c) => {
        const url = urls.get(c.storage_path ?? "");
        return (
          <li key={c.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 py-3">
            <div className="min-w-60 flex-1">
              <p className="font-semibold">
                {c.user_id ? <Link href={`/admin/clientes/${c.user_id}`} className={LINK}>{c.student_name}</Link> : c.student_name}
              </p>
              <p className="text-sm text-tinta-suave">{c.title}. {formatDate(c.issued_at)}. Código {c.code}</p>
            </div>
            {url && <a href={url} target="_blank" rel="noreferrer" aria-label={`Abrir PDF de ${c.student_name}`} className={LINK}>Abrir PDF</a>}
            {c.revoked_at ? <Badge tone="lacre">Anulado</Badge> : (
              <>
                {!url && c.user_id && (
                  <ConfirmButton action={retryPdf.bind(null, c.id)} trigger="Crear PDF" title="¿Crear el PDF?" confirm="Crear PDF" variant="negro">
                    <p>Se crea con los mismos datos y el mismo código.</p>
                  </ConfirmButton>
                )}
                <ConfirmButton action={revokeCertificate.bind(null, c.id)} trigger="Anular" triggerLabel={`Anular certificado de ${c.student_name}`} title="¿Anular este certificado?" confirm="Anular certificado">
                  <p>No se puede deshacer. Si había un error en el nombre, después puedes generar otro con un código nuevo.</p>
                </ConfirmButton>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
