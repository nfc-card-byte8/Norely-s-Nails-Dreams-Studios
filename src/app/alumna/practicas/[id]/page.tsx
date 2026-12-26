import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ButtonLink, Notice, PageHeader } from "@/components/ui";
import { getCourses, getPractices, type Practice } from "@/features/alumna/data";
import { longDate } from "@/features/alumna/dates";
import { PaymentSlot } from "@/features/alumna/payment-slot";
import { PracticeForm } from "@/features/alumna/practice-form";
import { practiceState, STATE_LABEL } from "@/features/alumna/practice-status";
import { paymentOptions } from "@/features/alumna/syllabus";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Práctica" };

const LINK = "font-semibold text-oro-hondo underline underline-offset-4";

async function Submission({ submission }: { submission: Practice["practice_submissions"][number] }) {
  const paths = submission.submission_files.map((f) => f.storage_path);
  const supabase = await createClient();
  const { data: files } = paths.length ? await supabase.storage.from("practice-files").createSignedUrls(paths, 60 * 60) : { data: [] };
  return (
    <li className="py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h3 className="font-sans text-lg font-semibold">{STATE_LABEL[submission.status]}</h3>
        <p className="text-tinta-suave">Entregada el {longDate(submission.created_at)}</p>
      </div>
      {submission.score !== null && <p className="mt-3 font-titular text-titular-m">{submission.score} de 100</p>}
      {submission.feedback && (
        <div className="mt-3 border-l border-oro pl-5">
          <p className="text-sm text-tinta-suave">Comentario de la academia</p>
          <p className="max-w-prose whitespace-pre-line">{submission.feedback}</p>
        </div>
      )}
      {submission.note && (
        <div className="mt-4">
          <p className="text-sm text-tinta-suave">Tu comentario</p>
          <p className="max-w-prose whitespace-pre-line">{submission.note}</p>
        </div>
      )}
      <ul className="mt-4 flex flex-wrap gap-x-6">
        {files?.map((file, i) =>
          file.signedUrl ? (
            <li key={file.path}>
              <a href={file.signedUrl} target="_blank" rel="noopener noreferrer" className={`${LINK} inline-flex min-h-11 items-center`}>
                Archivo {i + 1}
              </a>
            </li>
          ) : null,
        )}
      </ul>
    </li>
  );
}

export default async function PracticePage({ params }: PageProps<"/alumna/practicas/[id]">) {
  const { id } = await params;
  const path = `/alumna/practicas/${id}`;
  const user = await requireRole(["client", "admin"], path);
  if (!z.uuid().safeParse(id).success) notFound();
  const [[practice], courses] = await Promise.all([getPractices(user.id, id), getCourses(user.id)]);
  if (!practice) notFound();

  const course = courses.find((c) => c.levels.some((l) => l.id === practice.level_id));
  const level = course?.levels.find((l) => l.id === practice.level_id);
  const submissions = practice.practice_submissions;
  const state = practiceState(submissions, level?.completed ?? false);
  const pending = state === "ready" || state === "rejected";

  return (
    <>
      <p className="mb-3">
        <Link href="/alumna/practicas" className={LINK}>Prácticas</Link>
        {practice.levels && <span className="text-tinta-suave"> / {practice.levels.title}</span>}
      </p>
      <PageHeader title={practice.title} />
      <div className="max-w-3xl space-y-12">
        {practice.instructions && <div className="max-w-prose whitespace-pre-line text-lg leading-relaxed">{practice.instructions}</div>}

        {pending && course && level && practice.published && (
          !level.modules.some((m) => m.open) ? (
            <PaymentSlot options={paymentOptions(course, level)} returnTo={path} />
          ) : level.completed ? (
            <section aria-labelledby="entrega">
              <h2 id="entrega" className="mb-5 text-titular-s">{state === "rejected" ? "Vuelve a entregarla" : "Entrega tu trabajo"}</h2>
              <PracticeForm practiceId={practice.id} userId={user.id} />
            </section>
          ) : (
            <Notice>Hay clases nuevas en este nivel. Complétalas para volver a entregar.</Notice>
          )
        )}
        {state === "locked" && (
          <div className="space-y-5">
            <Notice>
              Podrás entregarla cuando completes el nivel{level && `. Llevas ${level.done} de ${level.total} clases`}.
              {level?.modules.some((m) => !m.open) &&
                " Te falta abrir algún módulo de este nivel: puedes hacerlo desde el temario."}
            </Notice>
            {course && <ButtonLink href={`/alumna/cursos/${course.slug}`}>Ver el temario</ButtonLink>}
          </div>
        )}

        {submissions.length > 0 && (
          <section aria-labelledby="entregas">
            <h2 id="entregas" className="text-titular-s">{submissions.length > 1 ? "Tus entregas" : "Tu entrega"}</h2>
            <ul className="mt-3 divide-y divide-hueso-hondo border-y border-hueso-hondo">
              {submissions.map((submission) => <Submission key={submission.id} submission={submission} />)}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
