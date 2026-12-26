import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { CandidateList, CertificateList } from "@/features/admin/certificados/lists";
import { reviewSubmission } from "@/features/admin/entregas/actions";
import { STATUS } from "@/features/admin/entregas/labels";
import { ActionForm, RadioField, TextArea, TextField } from "@/features/admin/form";
import { formatDate } from "@/features/admin/parse";
import { adminClient, must, uuidOr404 } from "@/features/admin/server";
import { signedUrls } from "@/features/admin/signed-urls";
import { Badge, LINK, ROWS, Section, Trail } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Valorar práctica" };

function Attachment({ url, path, n }: { url: string | undefined; path: string; n: number }) {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  if (!url) return <p className="text-lacre">Falta el archivo {n}.</p>;
  return (
    <figure>
      {["jpg", "jpeg", "png", "webp"].includes(ext) && (
        // eslint-disable-next-line @next/next/no-img-element -- archivo privado con enlace temporal
        <img src={url} alt={`Archivo ${n} de la práctica`} className="max-h-[32rem] w-full rounded-md bg-hueso-hondo object-contain" />
      )}
      {["mp4", "mov"].includes(ext) && <video src={url} controls preload="metadata" className="max-h-[32rem] w-full rounded-md bg-negro" />}
      <figcaption className="mt-2">
        <a href={url} target="_blank" rel="noreferrer" className={LINK}>Abrir archivo {n} ({ext.toUpperCase()})</a>
      </figcaption>
    </figure>
  );
}

export default async function SubmissionPage({ params }: PageProps<"/admin/entregas/[id]">) {
  const { db } = await adminClient();
  const id = uuidOr404((await params).id);
  const submission = must(await db.from("practice_submissions")
    .select("*, profiles!practice_submissions_user_id_fkey(id, full_name, email), practices(title, instructions, level_id, levels(title, course_id, courses(title))), submission_files(id, storage_path)")
    .eq("id", id).order("created_at", { referencedTable: "submission_files" }).maybeSingle());
  if (!submission) notFound();
  const { profiles: student, practices: practice } = submission;
  const [urls, others, candidates, certificates] = await Promise.all([
    signedUrls(db, "practice-files", submission.submission_files.map((f) => f.storage_path)),
    db.from("practice_submissions").select("id, status, score, feedback, created_at").eq("practice_id", submission.practice_id)
      .eq("user_id", submission.user_id).neq("id", id).order("created_at", { ascending: false }).then(must),
    db.rpc("certificate_candidates", { p_user: submission.user_id }).then(must),
    db.from("certificates").select("*").eq("user_id", submission.user_id).is("revoked_at", null)
      .or(`level_id.eq.${practice.level_id},course_id.eq.${practice.levels.course_id}`).then(must),
  ]);

  return (
    <>
      <Trail items={[{ href: "/admin/entregas", label: "Prácticas entregadas" }]} />
      <PageHeader title={practice.title}>
        <p><Link href={`/admin/clientes/${student.id}`} className={LINK}>{student.full_name || student.email}</Link>, {formatDate(submission.created_at)}</p>
        <p>{practice.levels.courses.title}: {practice.levels.title}</p>
      </PageHeader>

      {candidates.length + certificates.length > 0 && (
        <section aria-label="Certificado" className="mb-12">
          <CandidateList candidates={candidates} />
          <CertificateList certificates={certificates} />
        </section>
      )}

      <div className="grid gap-12 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-8">
          {submission.note && <blockquote className="whitespace-pre-line border-l-2 border-oro pl-5">{submission.note}</blockquote>}
          {submission.submission_files.length === 0 && <p>No ha adjuntado archivos.</p>}
          {submission.submission_files.map((f, i) => <Attachment key={f.id} url={urls.get(f.storage_path)} path={f.storage_path} n={i + 1} />)}
          {practice.instructions && (
            <details>
              <summary className={`${LINK} cursor-pointer`}>Ver lo que se pedía</summary>
              <p className="mt-3 whitespace-pre-line">{practice.instructions}</p>
            </details>
          )}
        </div>
        <div>
          <h2 className="mb-1 text-titular-s">Valoración</h2>
          <p className="mb-5"><Badge tone={STATUS[submission.status].tone}>{STATUS[submission.status].label}</Badge></p>
          <ActionForm action={reviewSubmission.bind(null, id)} submit="Guardar valoración">
            <RadioField legend="Resultado" name="status" options={[["approved", "Aprobada"], ["rejected", "No aprobada"]]} defaultValue={submission.status} />
            <TextField label="Nota de 0 a 100 (opcional)" name="score" inputMode="numeric" defaultValue={submission.score} />
            <TextArea label="Comentario para la alumna" name="feedback" rows={6} defaultValue={submission.feedback} hint="Si no la apruebas, podrá volver a entregarla." />
          </ActionForm>
        </div>
      </div>

      {others.length > 0 && (
        <Section title="Otras entregas de esta práctica">
          <ul className={ROWS}>
            {others.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-4 py-3">
                <div className="min-w-52 flex-1">
                  <Link href={`/admin/entregas/${o.id}`} className={LINK}>{formatDate(o.created_at)}</Link>
                  {o.feedback && <p className="line-clamp-2 text-sm text-tinta-suave">{o.feedback}</p>}
                </div>
                <Badge tone={STATUS[o.status].tone}>{STATUS[o.status].label}</Badge>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
