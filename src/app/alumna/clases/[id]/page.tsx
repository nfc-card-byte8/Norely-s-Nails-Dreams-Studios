import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ButtonLink, Notice, PageHeader } from "@/components/ui";
import { getCourses, getLessonContent } from "@/features/alumna/data";
import { DoneButton } from "@/features/alumna/done-button";
import { PaymentSlot } from "@/features/alumna/payment-slot";
import { courseLessons, paymentOptions } from "@/features/alumna/syllabus";
import { VideoPlayer } from "@/features/alumna/video-player";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Clase" };

const LINK = "font-semibold text-oro-hondo underline underline-offset-4";

async function findLesson(id: string, userId: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("lessons").select("modules(levels(courses(slug)))").eq("id", id).maybeSingle();
  if (error) throw error;
  const slug = data?.modules?.levels?.courses?.slug;
  if (!slug) return null;

  const [course] = await getCourses(userId, slug);
  if (!course) return null;
  const all = courseLessons(course);
  const at = all.findIndex(({ lesson }) => lesson.id === id);
  if (at < 0) return null;
  return { course, ...all[at], previous: all[at - 1]?.lesson, next: all[at + 1]?.lesson };
}

export default async function LessonPage({ params }: PageProps<"/alumna/clases/[id]">) {
  const { id } = await params;
  const path = `/alumna/clases/${id}`;
  const user = await requireRole(["client", "admin"], path);
  const found = await findLesson(id, user.id);
  if (!found) notFound();
  const { course, level, mod, lesson, previous, next } = found;
  const content = await getLessonContent(id);

  return (
    <>
      <p className="mb-3">
        <Link href={`/alumna/cursos/${course.slug}`} className={LINK}>{course.title}</Link>
        <span className="text-tinta-suave"> / {level.title} / {mod.title}</span>
      </p>
      <PageHeader title={lesson.title}>{lesson.summary}</PageHeader>

      {!content ? (
        <PaymentSlot options={paymentOptions(course, level, mod)} returnTo={path} />
      ) : (
        <div className="max-w-3xl space-y-12">
          {content.videos.map((video) => (
            <section key={video.id} aria-label={video.title}>
              <VideoPlayer video={video} />
              {(content.videos.length > 1 || video.title !== lesson.title) && <p className="mt-2 text-tinta-suave">{video.title}</p>}
            </section>
          ))}
          {content.body && <div className="max-w-prose whitespace-pre-line text-lg leading-relaxed">{content.body}</div>}
          {content.guides.length > 0 && (
            <section aria-labelledby="guias">
              <h2 id="guias" className="text-titular-s">Guías</h2>
              <ul className="mt-3 divide-y divide-hueso-hondo border-y border-hueso-hondo">
                {content.guides.map((guide) => (
                  <li key={guide.id}>
                    {/* Es una descarga, no una página: con <Link> se pediría por adelantado. */}
                    <a href={`/alumna/guias/${guide.id}`} className="flex min-h-12 items-center justify-between gap-4 py-2 hover:underline">
                      {guide.title}
                      <span className="shrink-0 font-semibold text-oro-hondo">Descargar PDF</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {content.videos.length === 0 && content.guides.length === 0 && !content.body && (
            <Notice>El contenido de esta clase todavía no está publicado.</Notice>
          )}

          <div className="space-y-6 border-t border-hueso-hondo pt-8">
            {level.completed && (
              <Notice>
                Has completado {level.title}. <Link href="/alumna/practicas" className={LINK}>Ver sus prácticas</Link>
              </Notice>
            )}
            <DoneButton lessonId={lesson.id} done={lesson.done} />
          </div>
        </div>
      )}

      <nav aria-label="Otras clases" className="mt-12 flex max-w-3xl flex-wrap justify-between gap-3">
        {previous ? <ButtonLink variant="linea" href={`/alumna/clases/${previous.id}`}>Clase anterior</ButtonLink> : <span />}
        {next && <ButtonLink variant="linea" href={`/alumna/clases/${next.id}`}>Clase siguiente</ButtonLink>}
      </nav>
    </>
  );
}
