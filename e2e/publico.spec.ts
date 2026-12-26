import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) {
  throw new Error("Estas pruebas crean datos: solo se ejecutan contra Supabase en local.");
}
const db = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

test("ver un curso, consultar su precio y guardar la consulta", async ({ page }) => {
  const id = Date.now();
  const slug = `prueba-${id}`;
  const title = `Curso de prueba ${id}`;
  const { data: course } = await db.from("courses").insert({ slug, title, published: true }).select("id").single().throwOnError();
  try {
    const { data: level } = await db.from("levels").insert({ course_id: course.id, title: "Nivel de prueba", published: true, price_cents: 9900 }).select("id").single().throwOnError();
    await db.from("levels").insert({ course_id: course.id, title: "Nivel en borrador" }).throwOnError();
    await db.from("modules").insert({ level_id: level.id, title: "Módulo de prueba", published: true }).throwOnError();

    await page.goto("/cursos");
    await page.getByRole("link", { name: title }).click();
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText("Módulo de prueba")).toBeVisible();
    await expect(page.getByText("Nivel en borrador")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Apuntarme al nivel" })).toHaveAttribute("href", `/pagar/level/${level.id}?volver=/alumna`);

    await page.getByRole("link", { name: "Consultar precio" }).click();
    await expect(page.getByLabel("Curso que te interesa")).toHaveValue(slug);
    await page.getByLabel("Nombre").fill("Lucía Prueba");
    await page.getByLabel("Correo").fill("no-es-un-correo");
    await page.getByLabel("Tu consulta").fill("¿Qué precio tiene?");
    await page.getByRole("button", { name: "Enviar consulta" }).click();
    await expect(page.getByText("Escribe un correo válido")).toBeVisible();
    await expect(page.getByLabel("Tu consulta")).toHaveValue("¿Qué precio tiene?");
    await expect(page.getByLabel("Curso que te interesa")).toHaveValue(slug);

    const email = `consulta-${id}@test.local`;
    await page.getByLabel("Correo").fill(email);
    await page.getByRole("button", { name: "Enviar consulta" }).click();
    await expect(page.getByText(`Te responderemos a ${email}`)).toBeVisible();
    const { data: saved } = await db.from("contact_requests").select("course_id, message").eq("email", email).single().throwOnError();
    expect(saved).toEqual({ course_id: course.id, message: "¿Qué precio tiene?" });
    await db.from("contact_requests").delete().eq("email", email);
  } finally {
    await db.from("courses").delete().eq("id", course.id);
  }
});

test("un curso que no existe responde 404", async ({ page }) => {
  expect((await page.goto("/cursos/no-existe"))?.status()).toBe(404);
});
