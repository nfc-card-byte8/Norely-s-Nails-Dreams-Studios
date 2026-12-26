import type { Metadata } from "next";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { supabaseEnv } from "@/lib/env";
import { formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Cursos" };

async function getCourses() {
  if (!supabaseEnv) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, title, summary, price_cents, currency, levels(id, title, position)")
    .eq("published", true)
    .order("position")
    .order("position", { referencedTable: "levels" });
  if (error) throw error;
  return data;
}

export default async function CoursesPage() {
  const courses = await getCourses();
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <PageHeader title="Cursos" />
      {courses.length === 0 ? (
        <EmptyState
          title="Estamos preparando el temario"
          action={<ButtonLink href="/registro">Crear cuenta</ButtonLink>}
        >
          Los cursos aparecerán aquí en cuanto se publiquen. Puedes crear tu cuenta desde ahora.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-hueso-hondo border-y border-hueso-hondo">
          {courses.map((course) => (
            <li key={course.id} className="grid gap-4 py-8 md:grid-cols-[2fr_1fr]">
              <div>
                <h2 className="text-titular-s">{course.title}</h2>
                <p className="mt-2 max-w-prose text-tinta-suave">{course.summary}</p>
                <p className="mt-3 font-semibold">{formatPrice(course.price_cents, course.currency)}</p>
              </div>
              <ul className="space-y-1">
                {course.levels.map((level) => (
                  <li key={level.id}>{level.title}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
