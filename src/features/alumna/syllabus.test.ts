import { describe, expect, it } from "vitest";
import { buildCourse, nextLesson, paymentOptions, percent, type CourseRow } from "./syllabus";

const row = (id: string, position = 0, published = true) => ({ id, title: id, summary: "", position, published, price_cents: null, monthly_price_cents: null, currency: "eur" });
const course: CourseRow = {
  ...row("curso"),
  slug: "curso",
  levels: [
    { ...row("n2", 2), modules: [{ ...row("m3"), lessons: [row("c4")] }] },
    {
      ...row("n1", 1),
      modules: [
        { ...row("m2", 2), lessons: [row("c3")] },
        { ...row("m1", 1), lessons: [row("c2", 2), row("c1", 1), row("borrador", 0, false)] },
        { ...row("oculto", 0, false), lessons: [row("c0")] },
      ],
    },
  ],
};

describe("buildCourse", () => {
  it("ordena y deja fuera lo no publicado", () => {
    const built = buildCourse(course, new Set(), new Set());
    expect(built.levels.map((l) => l.id)).toEqual(["n1", "n2"]);
    expect(built.levels[0].modules.flatMap((m) => m.lessons.map((l) => l.id))).toEqual(["c1", "c2", "c3"]);
    expect(built.open).toBe(false);
  });

  it("completa el nivel solo con todas sus clases, también las de módulos sin pagar", () => {
    const half = buildCourse(course, new Set(["c1", "c2"]), new Set(["m1"]));
    expect(half.levels[0]).toMatchObject({ done: 2, total: 3, completed: false });
    expect(percent(half.levels[0])).toBe(67);
    expect(buildCourse(course, new Set(["c1", "c2", "c3"]), new Set()).levels[0].completed).toBe(true);
  });

  it("conserva lo oculto que ya se pagó, sin contarlo para el nivel ni volver a venderlo", () => {
    const built = buildCourse(course, new Set(), new Set(["oculto"]));
    expect(built.levels[0].modules.map((m) => m.id)).toEqual(["oculto", "m1", "m2"]);
    expect(built.levels[0].total).toBe(3);
    expect(buildCourse(course, new Set(), new Set(["oculto"]), false).levels[0].modules.map((m) => m.id)).toEqual(["m1", "m2"]);
    const hidden = buildCourse({ ...course, published: false }, new Set(), new Set(["m1"]));
    expect(hidden.open).toBe(true);
    expect(paymentOptions(hidden)).toEqual([]);
  });

  it("no da por completado un nivel vacío", () => {
    const empty = buildCourse({ ...course, levels: [{ ...row("vacio"), modules: [] }] }, new Set(), new Set());
    expect(empty.levels[0].completed).toBe(false);
    expect(percent(empty.levels[0])).toBe(0);
  });
});

it("nextLesson salta las hechas y las cerradas", () => {
  expect(nextLesson(buildCourse(course, new Set(["c1"]), new Set(["m1", "m3"])))?.id).toBe("c2");
  expect(nextLesson(buildCourse(course, new Set(["c1", "c2"]), new Set(["m1", "m3"])))?.id).toBe("c4");
  expect(nextLesson(buildCourse(course, new Set(), new Set()))).toBeUndefined();
});

it("paymentOptions ofrece módulo, nivel y curso, o los niveles que faltan", () => {
  const built = buildCourse(course, new Set(), new Set(["m3"]));
  const [level] = built.levels;
  expect(paymentOptions(built, level, level.modules[0]).map((o) => `${o.kind}:${o.id}`)).toEqual(["module:m1", "level:n1", "course:curso"]);
  expect(paymentOptions(built).map((o) => o.id)).toEqual(["n1", "curso"]);
});
