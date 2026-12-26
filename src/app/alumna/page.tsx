import type { Metadata } from "next";
import Link from "next/link";
import { Nail } from "@/components/nail";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { getCourses } from "@/features/alumna/data";
import { longDate } from "@/features/alumna/dates";
import { nextLesson, percent, type Course } from "@/features/alumna/syllabus";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mis cursos" };

type Grant = { course_id: string | null; level_id: string | null; module_id: string | null; expires_at: string | null };

/** El curso, nivel o módulo al que se refiere un acceso, si sigue publicado en este curso. */
function grantTarget(course: Course, grant: Grant) {
  const parts = [
    { id: course.id, title: course.title, modules: course.levels.flatMap((l) => l.modules) },
    ...course.levels.flatMap((level) => [level, ...level.modules.map((mod) => ({ ...mod, modules: [mod] }))]),
  ];
  return parts.find((p) => p.id === (grant.course_id ?? grant.level_id ?? grant.module_id));
}

function CourseSummary({ course, grants, now }: { course: Course; grants: Grant[]; now: Date }) {
  const next = nextLesson(course);
  const own = grants.flatMap((grant) => {
    const target = grantTarget(course, grant);
    return target && grant.expires_at ? [{ target, expiresAt: grant.expires_at }] : [];
  });
  const active = own.filter((g) => new Date(g.expiresAt) > now);
  // Un acceso vencido solo importa si nada posterior lo ha vuelto a abrir.
  const expired = own.filter((g) => new Date(g.expiresAt) <= now && g.target.modules.some((m) => !m.open));

  return (
    <li className="py-10">
      <h2 className="text-titular-m">
        <Link href={`/alumna/cursos/${course.slug}`} className="hover:underline">{course.title}</Link>
      </h2>
      {active.map(({ target, expiresAt }) => (
        <p key={target.id + expiresAt} className="mt-2 text-tinta-suave">{target.title}: al día hasta el {longDate(expiresAt)}</p>
      ))}
      {expired.map(({ target, expiresAt }) => (
        <p key={target.id + expiresAt} className="mt-2 text-lacre">{target.title}: el acceso venció el {longDate(expiresAt)}</p>
      ))}
      <ol className="mt-7 flex flex-wrap gap-x-10 gap-y-6">
        {course.levels.map((level, i) => (
          <li key={level.id} className="flex items-center gap-4">
            <Nail value={percent(level)} delay={i * 120} className="h-20 w-auto shrink-0" />
            <div>
              <p className="font-semibold">{level.title}</p>
              <p className="text-tinta-suave">{level.done} de {level.total} clases</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-7 flex flex-wrap gap-3">
        {next && <ButtonLink href={`/alumna/clases/${next.id}`}>{`Seguir con «${next.title}»`}</ButtonLink>}
        <ButtonLink href={`/alumna/cursos/${course.slug}`} variant="linea">Ver el temario</ButtonLink>
      </div>
    </li>
  );
}

export default async function StudentPage() {
  const user = await requireRole(["client", "admin"], "/alumna");
  const supabase = await createClient();
  const [courses, grants] = await Promise.all([
    getCourses(user.id),
    supabase
      .from("access_grants")
      .select("course_id, level_id, module_id, expires_at")
      .eq("user_id", user.id)
      .is("revoked_at", null)
      .order("expires_at"),
  ]);
  if (grants.error) throw grants.error;

  const mine = courses.filter((course) => course.open || grants.data.some((grant) => grantTarget(course, grant)));
  const firstName = user.fullName.split(" ")[0];

  return (
    <>
      <PageHeader title={firstName ? `Hola, ${firstName}` : "Mis cursos"} />
      {mine.length === 0 ? (
        <EmptyState
          title="Todavía no tienes clases abiertas"
          action={<ButtonLink href="/cursos">Ver cursos</ButtonLink>}
        >
          Cuando pagues un curso, un nivel o un módulo, sus clases aparecerán aquí.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-hueso-hondo border-y border-hueso-hondo">
          {mine.map((course) => (
            <CourseSummary key={course.id} course={course} grants={grants.data} now={new Date()} />
          ))}
        </ul>
      )}
    </>
  );
}
