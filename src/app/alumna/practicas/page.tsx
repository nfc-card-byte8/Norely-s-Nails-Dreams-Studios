import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { getCourses, getPractices } from "@/features/alumna/data";
import { practiceState, STATE_LABEL } from "@/features/alumna/practice-status";
import { requireRole } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Prácticas" };

export default async function PracticesPage() {
  const user = await requireRole(["client", "admin"], "/alumna/practicas");
  const [practices, courses] = await Promise.all([getPractices(user.id), getCourses(user.id)]);
  const levels = new Map(courses.flatMap((c) => c.levels.map((l) => [l.id, l] as const)));
  const groups = Map.groupBy(practices, (p) => p.level_id);

  return (
    <>
      <PageHeader title="Prácticas">Al completar todas las clases de un nivel, sube aquí tu trabajo para que la academia lo valore.</PageHeader>
      {groups.size === 0 ? (
        <EmptyState title="Todavía no tienes prácticas" action={<ButtonLink href="/alumna">Ir a mis cursos</ButtonLink>}>
          Aparecerán aquí cuando tengas un nivel abierto que las incluya.
        </EmptyState>
      ) : (
        <div className="max-w-3xl space-y-12">
          {[...groups].map(([levelId, items]) => {
            const level = levels.get(levelId);
            const { levels: parent } = items[0];
            return (
              <section key={levelId} aria-labelledby={levelId}>
                <h2 id={levelId} className="text-titular-s">{parent?.title ?? "Nivel retirado"}</h2>
                <p className="mt-1 text-tinta-suave">
                  {parent?.courses?.title}
                  {level && !level.completed && `. Llevas ${level.done} de ${level.total} clases`}
                </p>
                <ul className="mt-4 divide-y divide-hueso-hondo border-y border-hueso-hondo">
                  {items.map((practice) => {
                    const state = practiceState(practice.practice_submissions, level?.completed ?? false);
                    const score = practice.practice_submissions[0]?.score;
                    return (
                      <li key={practice.id}>
                        <Link
                          href={`/alumna/practicas/${practice.id}`}
                          className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 py-3 hover:underline"
                        >
                          <span className="font-semibold">{practice.title}</span>
                          <span className={state === "ready" || state === "rejected" ? "font-semibold text-oro-hondo" : "text-tinta-suave"}>
                            {STATE_LABEL[state]}
                            {typeof score === "number" && ` (${score} de 100)`}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
