import { Nail } from "@/components/nail";
import { ButtonLink } from "@/components/ui";
import { CourseList } from "@/features/publico/course-list";
import { listCourses } from "@/features/publico/courses";

const FAN = [0, 25, 50, 75, 100];

const STEPS = [
  { title: "Aprende con cada clase", text: "Vídeos y guías en PDF, ordenados por niveles y módulos. Avanzas a tu ritmo." },
  { title: "Sube tus prácticas", text: "Al completar un nivel, envías tu trabajo y la academia lo valora." },
  { title: "Recibe tu certificado", text: "Con las prácticas aprobadas, la academia emite tu certificado." },
];

export default async function HomePage() {
  const courses = await listCourses();
  return (
    <>
      <section className="sobre-negro overflow-hidden bg-negro text-hueso">
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-5 pt-10 pb-16 md:grid-cols-[1.1fr_1fr] md:pt-16 md:pb-24">
          <div>
            <h1 className="text-titular-l text-oro-claro">Tu oficio empieza en una uña sin pintar</h1>
            <p className="mt-6 max-w-md text-lg">
              Formación en manicura y pedicura, desde cero hasta nivel profesional.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/cursos" variant="oro">Ver cursos</ButtonLink>
              <ButtonLink href="/registro" variant="linea">Crear cuenta</ButtonLink>
            </div>
          </div>
          {/* Un muestrario: cinco uñas, de natural a esmaltada. */}
          <div className="relative mx-auto h-64 w-full max-w-sm sm:h-[26rem]">
            {FAN.map((value, i) => (
              <div
                key={value}
                className="absolute bottom-0 left-1/2 h-full w-16 origin-bottom sm:w-24"
                style={{ transform: `translateX(-50%) rotate(${(i - 2) * 19}deg)` }}
              >
                <Nail value={value} delay={200 + i * 160} className="w-full drop-shadow-[0_6px_10px_#0008]" />
                <div className="mx-auto -mt-1 h-full w-2.5 bg-oro/50" />
              </div>
            ))}
            <div className="absolute -bottom-3 left-1/2 size-7 -translate-x-1/2 rounded-full border-4 border-oro bg-negro" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
        <h2 className="max-w-lg text-titular-m">Cómo avanzas en la academia</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-5">
              <Nail value={((i + 1) / STEPS.length) * 100} className="h-24 shrink-0" />
              <div>
                <h3 className="text-titular-s">{step.title}</h3>
                <p className="mt-2 text-tinta-suave">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {courses.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pb-16 sm:pb-24">
          <h2 className="mb-8 text-titular-m">Elige por dónde empezar</h2>
          <CourseList courses={courses.slice(0, 3)} heading="h3" />
          {courses.length > 3 && <ButtonLink href="/cursos" variant="linea" className="mt-8">Ver todos los cursos</ButtonLink>}
        </section>
      )}

      <section className="bg-hueso-claro">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-12 gap-y-6 px-5 py-14 sm:py-16">
          <div>
            <h2 className="text-titular-m">Precios a consultar</h2>
            <p className="mt-3 max-w-prose text-lg text-tinta-suave">
              Puedes apuntarte a un curso, a un nivel o a un módulo suelto. Dinos qué quieres aprender y te informamos.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/contacto">Consultar precios</ButtonLink>
            <ButtonLink href="/academia" variant="linea">Conocer la academia</ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
