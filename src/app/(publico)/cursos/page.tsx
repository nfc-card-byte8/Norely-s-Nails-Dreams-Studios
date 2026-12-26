import type { Metadata } from "next";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { CourseList } from "@/features/publico/course-list";
import { listCourses } from "@/features/publico/courses";

export const metadata: Metadata = {
  title: "Cursos",
  description: "Cursos de manicura y pedicura por niveles y módulos, desde cero hasta nivel profesional.",
};

export default async function CoursesPage() {
  const courses = await listCourses();
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <PageHeader title="Cursos">
        <p>Entra en cada curso para ver su temario por niveles y módulos.</p>
      </PageHeader>
      {courses.length === 0 ? (
        <EmptyState
          title="Estamos preparando el temario"
          action={<ButtonLink href="/contacto">Preguntar por los cursos</ButtonLink>}
        >
          Los cursos aparecerán aquí en cuanto se publiquen. Mientras tanto, cuéntanos qué quieres aprender.
        </EmptyState>
      ) : (
        <CourseList courses={courses} />
      )}
    </div>
  );
}
