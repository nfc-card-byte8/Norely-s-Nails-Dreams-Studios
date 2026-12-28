import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Nail } from "@/components/nail";
import { getCourse, mediaUrl } from "@/features/publico/courses";
import { EnrollLink } from "@/features/publico/enroll-link";
import { formatPrices } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/cursos/[slug]">): Promise<Metadata> {
  const course = await getCourse((await params).slug);
  if (!course) return { title: "Curso no encontrado" };
  return {
    title: course.title,
    description: course.summary || undefined,
    openGraph: course.cover_path ? { images: [mediaUrl(course.cover_path)] } : undefined,
  };
}

export default async function CoursePage({ params }: PageProps<"/cursos/[slug]">) {
  const course = await getCourse((await params).slug);
  if (!course) notFound();
  const { levels, slug } = course;
  const sellsModules = levels.some((level) => level.modules.some((module) => (module.price_cents ?? module.monthly_price_cents) !== null));
  return (
    <>
      <section className="bg-hueso-claro">
        <div className={`mx-auto grid max-w-6xl items-center gap-10 px-5 pt-10 pb-14 md:pt-14 md:pb-20 ${course.cover_path ? "md:grid-cols-[1.2fr_1fr]" : ""}`}>
          <div>
            <h1 className="max-w-3xl text-titular-l">{course.title}</h1>
            {course.summary && <p className="mt-6 max-w-xl text-lg text-tinta-suave">{course.summary}</p>}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <EnrollLink kind="course" id={course.id} slug={slug} priceCents={course.price_cents ?? course.monthly_price_cents} />
              <p>
                Curso completo: <strong>{formatPrices(course.price_cents, course.monthly_price_cents, course.currency).toLowerCase()}</strong>
              </p>
            </div>
          </div>
          {course.cover_path && (
            <Image
              src={mediaUrl(course.cover_path)}
              alt=""
              width={960}
              height={720}
              sizes="(min-width: 768px) 30rem, 100vw"
              loading="eager"
              className="aspect-4/3 w-full object-cover"
            />
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-14 sm:py-20">
        {course.description && <p className="mb-14 max-w-prose whitespace-pre-line text-lg">{course.description}</p>}
        <h2 className="text-titular-m">Temario</h2>
        {sellsModules && (
          <p className="mt-3 max-w-prose text-tinta-suave">
            Un módulo suelto abre solo sus clases. Para entregar las prácticas y optar al certificado hace falta el nivel
            completo.
          </p>
        )}
        {levels.length === 0 ? (
          <p className="mt-4 text-tinta-suave">Los niveles de este curso se publicarán pronto.</p>
        ) : (
          <ol className="mt-8 divide-y divide-hueso-hondo border-y border-hueso-hondo">
            {levels.map((level, i) => (
              <li key={level.id} className="grid grid-cols-[1.75rem_1fr] gap-x-5 py-12 sm:grid-cols-[2.25rem_1fr] sm:gap-x-10">
                <Nail value={((i + 1) / levels.length) * 100} className="w-full" />
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
                    <div>
                      <h3 className="text-titular-s">{level.title}</h3>
                      {level.summary && <p className="mt-1 max-w-prose text-tinta-suave">{level.summary}</p>}
                      <p className="mt-2 font-semibold">{formatPrices(level.price_cents, level.monthly_price_cents, level.currency)}</p>
                    </div>
                    {(level.price_cents ?? level.monthly_price_cents) !== null && (
                      <EnrollLink kind="level" id={level.id} slug={slug} priceCents={level.price_cents ?? level.monthly_price_cents} variant="linea" />
                    )}
                  </div>
                  <ul className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-2">
                    {level.modules.map((module) => (
                      <li key={module.id}>
                        <h4 className="font-semibold">{module.title}</h4>
                        {module.summary && <p className="mt-1 text-tinta-suave">{module.summary}</p>}
                        {module.lessons.length > 0 && (
                          <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-oro">
                            {module.lessons.map((lesson) => (
                              <li key={lesson.id}>{lesson.title}</li>
                            ))}
                          </ul>
                        )}
                        {(module.price_cents ?? module.monthly_price_cents) !== null && (
                          <div className="mt-4 flex flex-wrap items-center gap-4">
                            <EnrollLink kind="module" id={module.id} slug={slug} priceCents={module.price_cents ?? module.monthly_price_cents} variant="linea" />
                            <p>{formatPrices(module.price_cents, module.monthly_price_cents, module.currency)}</p>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}
