import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Nail } from "@/components/nail";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { getCourses } from "@/features/alumna/data";
import { PaymentSlot } from "@/features/alumna/payment-slot";
import { paymentOptions, percent, type Level } from "@/features/alumna/syllabus";
import { requireRole } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Temario" };

function LevelSection({ level }: { level: Level }) {
  const open = level.modules.some((m) => m.open);
  return (
    <section aria-labelledby={level.id} className="grid gap-6 border-t border-hueso-hondo py-10 md:grid-cols-[14rem_1fr] md:gap-12">
      <div className="flex items-start gap-5 md:flex-col">
        <Nail value={percent(level)} delay={0} className="h-28 w-auto shrink-0" />
        <div>
          <h2 id={level.id} className="text-titular-s">{level.title}</h2>
          <p className="mt-1 text-tinta-suave">{level.done} de {level.total} clases</p>
          {level.completed && open && (
            <ButtonLink href="/alumna/practicas" className="mt-4">Ver prácticas</ButtonLink>
          )}
        </div>
      </div>
      <div className="space-y-9">
        {level.summary && <p className="max-w-prose text-tinta-suave">{level.summary}</p>}
        {level.modules.map((mod) => (
          <section key={mod.id} aria-labelledby={mod.id}>
            <div className="flex items-baseline justify-between gap-4">
              <h3 id={mod.id} className="font-sans text-lg font-semibold">{mod.title}</h3>
              {!mod.open && <span className="shrink-0 text-tinta-suave">Cerrado</span>}
            </div>
            {mod.summary && <p className="mt-1 max-w-prose text-tinta-suave">{mod.summary}</p>}
            <ol className="mt-3 divide-y divide-hueso-hondo border-y border-hueso-hondo">
              {mod.lessons.map((lesson) => (
                <li key={lesson.id}>
                  <Link href={`/alumna/clases/${lesson.id}`} className="flex min-h-12 items-center gap-4 py-2 hover:underline">
                    <Nail value={lesson.done ? 100 : 0} className="h-7 w-auto shrink-0" />
                    <span className={lesson.open ? undefined : "text-tinta-suave"}>{lesson.title}</span>
                    {lesson.done && <span className="ml-auto shrink-0 text-sm text-tinta-suave">Hecha</span>}
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </section>
  );
}

export default async function SyllabusPage({ params }: PageProps<"/alumna/cursos/[slug]">) {
  const { slug } = await params;
  const path = `/alumna/cursos/${slug}`;
  const user = await requireRole(["client", "admin"], path);
  const [course] = await getCourses(user.id, slug);
  if (!course) notFound();

  return (
    <>
      <PageHeader title={course.title}>{course.summary}</PageHeader>
      {!course.open && course.levels.length > 0 && (
        <div className="mb-12">
          <PaymentSlot options={paymentOptions(course)} returnTo={path} />
        </div>
      )}
      {course.levels.length === 0 ? (
        <EmptyState title="Estamos preparando este curso">Sus clases aparecerán aquí en cuanto se publiquen.</EmptyState>
      ) : (
        course.levels.map((level) => <LevelSection key={level.id} level={level} />)
      )}
    </>
  );
}
