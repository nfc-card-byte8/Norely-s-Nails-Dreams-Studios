import Image from "next/image";
import Link from "next/link";
import { formatPrices } from "@/lib/format";
import { mediaUrl, type listCourses } from "./courses";
import { Fingertip } from "./hand";

export function CourseList({ courses, heading: Heading = "h2" }: {
  courses: Awaited<ReturnType<typeof listCourses>>;
  heading?: "h2" | "h3";
}) {
  return (
    <ul className="divide-y divide-hueso-hondo border-y border-hueso-hondo">
      {courses.map((course) => (
        <li key={course.id} className="group relative grid gap-x-10 gap-y-5 py-8 md:grid-cols-[14rem_1fr_auto] md:items-center">
          {course.cover_path ? (
            <Image
              src={mediaUrl(course.cover_path)}
              alt=""
              width={448}
              height={336}
              sizes="(min-width: 768px) 14rem, 100vw"
              className="aspect-4/3 w-full object-cover"
            />
          ) : (
            <div className="flex h-32 items-center justify-center gap-5 bg-hueso-claro md:h-42">
              {[0, 50, 100].map((value) => (
                <Fingertip key={value} value={value} className="h-24" />
              ))}
            </div>
          )}
          <div>
            <Heading className="text-titular-s">
              <Link href={`/cursos/${course.slug}`} className="underline-offset-6 after:absolute after:inset-0 group-hover:underline">
                {course.title}
              </Link>
            </Heading>
            {course.summary && <p className="mt-2 max-w-prose text-tinta-suave">{course.summary}</p>}
            {course.levels.length > 0 && (
              <p className="mt-3">
                {course.levels.length === 1 ? "1 nivel" : `${course.levels.length} niveles`}:{" "}
                {course.levels.map((level) => level.title).join(", ")}
              </p>
            )}
          </div>
          <p className="font-semibold">{formatPrices(course.price_cents, course.monthly_price_cents, course.currency)}</p>
        </li>
      ))}
    </ul>
  );
}
