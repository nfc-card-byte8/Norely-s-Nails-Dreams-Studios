import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { CourseList } from "@/features/publico/course-list";
import { listCourses } from "@/features/publico/courses";
import { Fingertip, Hand } from "@/features/publico/hand";

const STEPS = [
  { title: "Aprende", text: "Vídeos y guías en PDF, ordenados por niveles y módulos." },
  { title: "Practica", text: "Al completar un nivel, subes tu trabajo y la academia lo valora." },
  { title: "Certifícate", text: "Con las prácticas aprobadas, la academia puede emitir tu certificado." },
];

export default async function HomePage() {
  const courses = await listCourses();
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center px-5 md:grid-cols-[1.15fr_1fr] md:gap-8">
        <div className="pt-14 pb-10 md:py-24">
          <h1 className="text-titular-l">Haz de tus manos tu oficio</h1>
          <p className="mt-6 max-w-sm text-lg text-tinta-suave">
            Formación en manicura y pedicura, desde cero hasta nivel profesional.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-3">
            <ButtonLink href="/cursos">Ver cursos</ButtonLink>
            <Link href="/registro" className="inline-flex min-h-11 items-center underline decoration-oro underline-offset-8">Crear cuenta</Link>
          </div>
        </div>
        <Hand className="mx-auto max-h-96 w-full max-w-lg md:max-h-none md:self-end md:pt-10" />
      </section>

      <section className="bg-hueso-claro">
        <div className="mx-auto max-w-5xl px-5 py-20 sm:py-28">
          <h2 className="text-center text-titular-m">Tu camino en la academia</h2>
          <ol className="mt-14 grid gap-14 md:grid-cols-3 md:gap-10">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col items-center text-center">
                <Fingertip value={((i + 1) / STEPS.length) * 100} className="h-36" />
                <h3 className="mt-6 text-titular-s">{step.title}</h3>
                <p className="mt-2 max-w-64 text-tinta-suave">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {courses.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-20 sm:pt-28">
          <h2 className="mb-10 text-center text-titular-m">Cursos</h2>
          <CourseList courses={courses.slice(0, 3)} heading="h3" />
          {courses.length > 3 && (
            <p className="mt-10 text-center"><ButtonLink href="/cursos" variant="linea">Ver todos los cursos</ButtonLink></p>
          )}
        </section>
      )}

      <section className="mx-auto max-w-xl px-5 py-20 text-center sm:py-28">
        <h2 className="text-titular-m">Precios a consultar</h2>
        <p className="mt-4 text-lg text-tinta-suave">
          Puedes apuntarte a un curso, a un nivel o a un módulo suelto. Dinos qué quieres aprender y te informamos.
        </p>
        <ButtonLink href="/contacto" className="mt-8">Consultar precios</ButtonLink>
      </section>
    </>
  );
}
