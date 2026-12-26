import type { PaymentOption } from "@/features/pagos/targets";

type Row = { id: string; title: string; summary: string; position: number; published: boolean };
type Priced = { price_cents: number | null; monthly_price_cents: number | null; currency: string };

export type CourseRow = Row &
  Priced & {
    slug: string;
    levels: (Row & Priced & { modules: (Row & Priced & { lessons: Row[] })[] })[];
  };

export type Lesson = { id: string; title: string; summary: string; done: boolean; open: boolean };
type Part = { id: string; title: string; summary: string; priceCents: number | null; monthlyPriceCents: number | null; currency: string };
export type Module = Part & { open: boolean; lessons: Lesson[] };
export type Level = Part & {
  modules: Module[];
  total: number;
  done: number;
  /** Mismo criterio que `level_completed` en la base de datos. */
  completed: boolean;
};
export type Course = Part & { slug: string; levels: Level[]; open: boolean };

// Administración también recibe lo no publicado; aquí se ve como lo ve una alumna.
function visible<T extends Row>(rows: T[]) {
  return rows.filter((row) => row.published).sort((a, b) => a.position - b.position);
}

function part(row: Row & Priced): Part {
  return { id: row.id, title: row.title, summary: row.summary, priceCents: row.price_cents, monthlyPriceCents: row.monthly_price_cents, currency: row.currency };
}

/** Une el temario con las clases hechas y los módulos abiertos. */
export function buildCourse(row: CourseRow, done: Set<string>, openModules: Set<string>): Course {
  const levels = visible(row.levels).map((level): Level => {
    const modules = visible(level.modules).map((mod): Module => {
      const open = openModules.has(mod.id);
      return {
        ...part(mod),
        open,
        lessons: visible(mod.lessons).map(({ id, title, summary }) => ({ id, title, summary, open, done: done.has(id) })),
      };
    });
    const lessons = modules.flatMap((m) => m.lessons);
    const doneCount = lessons.filter((l) => l.done).length;
    return {
      ...part(level),
      modules,
      total: lessons.length,
      done: doneCount,
      completed: lessons.length > 0 && doneCount === lessons.length,
    };
  });
  return { ...part(row), slug: row.slug, levels, open: levels.some((l) => l.modules.some((m) => m.open)) };
}

export function courseLessons(course: Course) {
  return course.levels.flatMap((level) => level.modules.flatMap((mod) => mod.lessons.map((lesson) => ({ lesson, mod, level }))));
}

/** La primera clase abierta que queda por hacer. */
export function nextLesson(course: Course): Lesson | undefined {
  return courseLessons(course).find(({ lesson }) => lesson.open && !lesson.done)?.lesson;
}

export function percent(level: Level) {
  return level.total === 0 ? 0 : Math.round((level.done / level.total) * 100);
}

/** De lo más pequeño a lo más completo. Sin nivel ni módulo, ofrece el curso y cada nivel cerrado. */
export function paymentOptions(course: Course, level?: Level, mod?: Module): PaymentOption[] {
  const option = (kind: PaymentOption["kind"], { id, title, priceCents, monthlyPriceCents, currency }: Part) =>
    ({ kind, id, title, priceCents, monthlyPriceCents, currency });
  const levels = level ? [level] : course.levels.filter((l) => l.modules.some((m) => !m.open));
  return [...(mod ? [option("module", mod)] : []), ...levels.map((l) => option("level", l)), option("course", course)];
}
