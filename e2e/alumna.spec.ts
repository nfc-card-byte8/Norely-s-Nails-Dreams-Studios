import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "@cantoo/pdf-lib";
import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) {
  throw new Error("Estas pruebas crean datos: solo se ejecutan contra Supabase en local.");
}
const db = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const PASSWORD = "Una-clave-larga-7";
// Dos segundos de vídeo liso.
const WEBM = Buffer.from("GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAIsEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHYTbuMU6uEElTDZ1OsggEeTbuMU6uEHFO7a1OsggIW7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsirXsYMPQkBNgI1MYXZmNjAuMTYuMTAxV0GNTGF2ZjYwLjE2LjEwMUSJiECfQAAAAAAAFlSua8GuAQAAAAAAADjXgQFzxYgkSkDrWCKdPJyBACK1nIN1bmSIgQCGhVZfVlA4g4EBI+ODhDuaygDgibCBILqBEpqBAhJUw2f8c3OgY8CAZ8iaRaOHRU5DT0RFUkSHjUxhdmY2MC4xNi4xMDFzc9ZjwItjxYgkSkDrWCKdPGfIoUWjh0VOQ09ERVJEh5RMYXZjNjAuMzEuMTAyIGxpYnZweGfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MDIuMDAwMDAwMDAwAB9DtnXy54EAo72BAACA0AIAnQEqIAASAABHCIWFiJmEiAICAnWqA/gCCCEc8tD++w+L/6AR+gEfoBH/oBH/2Vj6Vj6Vj9ygo66BA+gA0QEAARAQABgAHlf0DAA1BwD++w+L/6AR+gEfoBH/oBH/2Vj6Vj6Vj9ygHFO7a5G7j7OBALeK94EB8YIBn/CBAw==", "base64");

function must<T>({ data, error }: { data: T; error: unknown }): NonNullable<T> {
  if (error || data === null) throw error ?? new Error("Sin datos");
  return data as NonNullable<T>;
}

async function samplePdf() {
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("Guia de prueba");
  return Buffer.from(await pdf.save());
}

async function createStudent() {
  const email = `alumna-${randomUUID()}@test.local`;
  const { data, error } = await db.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Lucía Prueba" },
  });
  if (error) throw error;
  return { id: data.user.id, email };
}

/** Un curso con un nivel, dos módulos de una clase y una práctica. */
async function createCourse() {
  const slug = `curso-${randomUUID()}`;
  const common = { published: true };
  const course = must(await db.from("courses").insert({ ...common, slug, title: `Manicura ${slug.slice(6, 14)}` }).select().single());
  const level = must(
    await db.from("levels").insert({ ...common, course_id: course.id, title: "Nivel inicial", price_cents: 12000 }).select().single(),
  );
  const modules = must(
    await db
      .from("modules")
      .insert([1, 2].map((n) => ({ ...common, level_id: level.id, title: `Módulo ${n}`, position: n })))
      .select()
      .order("position"),
  );
  const lessons = must(
    await db
      .from("lessons")
      .insert(modules.map((m, i) => ({ ...common, module_id: m.id, title: `Clase ${i + 1}`, position: i })))
      .select()
      .order("position"),
  );
  const [first] = lessons;
  must(await db.storage.from("lesson-videos").upload(`${first.id}/clase.webm`, WEBM, { contentType: "video/webm" }));
  must(await db.storage.from("lesson-guides").upload(`${first.id}/guia.pdf`, await samplePdf(), { contentType: "application/pdf" }));
  must(await db.from("lesson_contents").insert({ lesson_id: first.id, body: "Texto de pago" }).select());
  must(await db.from("lesson_videos").insert({ lesson_id: first.id, title: "Preparar la uña", storage_path: `${first.id}/clase.webm` }).select());
  const guide = must(
    await db.from("lesson_guides").insert({ lesson_id: first.id, title: "Limado: 5 pasos", storage_path: `${first.id}/guia.pdf` }).select().single(),
  );
  const practice = must(
    await db.from("practices").insert({ ...common, level_id: level.id, title: "Esmaltado liso", instructions: "Esmalta una mano" }).select().single(),
  );
  return { course, level, modules, lessons, guide, practice };
}

async function signIn(page: Page, email: string) {
  await page.goto("/entrar");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/alumna$/);
}

test("sin el pago al día, la clase enseña qué pagar y no su contenido", async ({ page }) => {
  const [student, { course, modules, lessons, guide }] = await Promise.all([createStudent(), createCourse()]);
  await signIn(page, student.email);
  await expect(page.getByText("Todavía no tienes clases abiertas")).toBeVisible();

  const response = await page.goto(`/alumna/clases/${lessons[0].id}`);
  const html = await response!.text();
  await expect(page.getByRole("heading", { name: "Este contenido se abre con el pago al día" })).toBeVisible();
  await expect(page.getByText("120,00")).toBeVisible();
  await expect(page.getByText("A consultar")).toHaveCount(2);
  expect(html).not.toContain("Texto de pago");
  expect(html).not.toContain("lesson-videos");
  expect((await page.request.get(`/alumna/guias/${guide.id}`)).status()).toBe(404);

  // Pagar un módulo abre solo ese módulo; al vencer se vuelve a cerrar.
  const grant = must(await db.from("access_grants").insert({ user_id: student.id, module_id: modules[0].id }).select().single());
  await page.reload();
  await expect(page.getByText("Texto de pago")).toBeVisible();
  await page.goto(`/alumna/clases/${lessons[1].id}`);
  await expect(page.getByRole("heading", { name: "Este contenido se abre con el pago al día" })).toBeVisible();

  const day = 24 * 60 * 60 * 1000;
  must(
    await db
      .from("access_grants")
      .update({ starts_at: new Date(Date.now() - 2 * day).toISOString(), expires_at: new Date(Date.now() - day).toISOString() })
      .eq("id", grant.id)
      .select(),
  );
  await page.goto(`/alumna/clases/${lessons[0].id}`);
  await expect(page.getByText("Texto de pago")).toHaveCount(0);
  await page.goto("/alumna");
  await expect(page.getByRole("heading", { name: course.title })).toBeVisible();
  await expect(page.getByText("Módulo 1: el acceso venció el")).toBeVisible();
});

test("clases, práctica, valoración y certificado", async ({ page }) => {
  const [student, { course, level, lessons, practice }] = await Promise.all([createStudent(), createCourse()]);
  must(await db.from("access_grants").insert({ user_id: student.id, level_id: level.id }).select());
  await signIn(page, student.email);

  // El primer enlace del vídeo falla, como si hubiera vencido: el reproductor pide otro.
  let requests = 0;
  await page.route("**/storage/v1/object/sign/lesson-videos/**", (route) => (requests++ === 0 ? route.fulfill({ status: 400 }) : route.continue()));
  await page.getByRole("link", { name: "Seguir con «Clase 1»" }).click();
  const video = page.getByLabel("Preparar la uña").locator("video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(0);
  expect(requests).toBeGreaterThan(1);

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /Limado: 5 pasos/ }).click()]);
  expect(download.suggestedFilename()).toBe("Limado 5 pasos.pdf");
  const guide = await readFile(await download.path());
  await expect(PDFDocument.load(guide)).rejects.toThrow(/encrypted/i);

  await page.goto(`/alumna/practicas/${practice.id}`);
  await expect(page.getByText("Llevas 0 de 2 clases")).toBeVisible();
  await expect(page.getByLabel("Fotos, vídeos o PDF de tu trabajo")).toHaveCount(0);

  for (const lesson of lessons) {
    await page.goto(`/alumna/clases/${lesson.id}`);
    await page.getByRole("button", { name: "He terminado esta clase" }).click();
    await expect(page.getByRole("button", { name: "Marcar como pendiente" })).toBeVisible();
  }
  await expect(page.getByText("Has completado Nivel inicial.")).toBeVisible();

  const input = page.getByLabel("Fotos, vídeos o PDF de tu trabajo");
  const send = async () => {
    await page.goto(`/alumna/practicas/${practice.id}`);
    await input.setInputFiles({ name: "notas.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
    await expect(page.getByText("«notas.txt» no es una foto")).toBeVisible();
    await input.setInputFiles({ name: "mano.pdf", mimeType: "application/pdf", buffer: await samplePdf() });
    await page.getByLabel("Comentario (opcional)").fill("Mi primera mano");
    await page.getByRole("button", { name: "Entregar práctica" }).click();
    await expect(page.getByRole("heading", { name: "Pendiente de valorar" })).toBeVisible();
    await expect(input).toHaveCount(0);
  };
  const review = async (status: "approved" | "rejected", score: number, feedback: string) =>
    must(await db.from("practice_submissions").update({ status, score, feedback }).eq("user_id", student.id).eq("status", "submitted").select());

  await send();
  await expect(page.getByRole("link", { name: "Archivo 1" })).toBeVisible();
  await review("rejected", 40, "Repasa la cutícula");
  await send();
  await expect(page.getByText("Repasa la cutícula")).toBeVisible();
  await review("approved", 95, "Muy limpio");
  await page.goto("/alumna/practicas");
  await expect(page.getByRole("link", { name: /Esmaltado liso Aprobada \(95 de 100\)/ })).toBeVisible();

  await page.goto("/alumna/certificados");
  await expect(page.getByText("Todavía no tienes certificados")).toBeVisible();
  const path = `${student.id}/certificado.pdf`;
  must(await db.storage.from("certificates").upload(path, await samplePdf(), { contentType: "application/pdf" }));
  const certificate = must(
    await db
      .from("certificates")
      .insert({ user_id: student.id, level_id: level.id, student_name: "Lucía Prueba", title: course.title, storage_path: path })
      .select()
      .single(),
  );
  await page.reload();
  await expect(page.getByText(`Código ${certificate.code}`)).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Descargar PDF" }).click()]);
  expect(file.suggestedFilename()).toBe(`certificado-${certificate.code}.pdf`);
});
