import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import type { Database } from "../src/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) {
  throw new Error("Estas pruebas crean cuentas: solo se ejecutan contra Supabase en local.");
}
const db = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const PASSWORD = "Una-clave-larga-7";
const stamp = Date.now();
const PDF = Buffer.from("%PDF-1.4\n%%EOF");

async function createUser(name: string, role: "client" | "admin") {
  const email = `${name.toLowerCase()}-${stamp}@test.local`;
  const { data, error } = await db.auth.admin.createUser({
    email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: `${name} Prueba${stamp}` },
  });
  if (error) throw error;
  const update = await db.from("profiles").update({ role }).eq("id", data.user.id);
  if (update.error) throw update.error;
  return { id: data.user.id, email };
}

async function signIn(page: Page, email: string) {
  await page.goto("/entrar");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function add(page: Page, kind: string, title: string) {
  await page.getByLabel(new RegExp(`(del|de la) ${kind} nuev[oa]$`)).fill(title);
  await page.getByRole("button", { name: `Añadir ${kind}` }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

async function publish(page: Page) {
  await page.getByLabel("Publicado").check();
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await expect(page.getByLabel("Publicado")).toBeChecked();
}

test.describe.configure({ mode: "serial" });

const course = `Manicura básica ${stamp}`;
let admin: Awaited<ReturnType<typeof createUser>>;
let student: Awaited<ReturnType<typeof createUser>>;

test.beforeAll(async () => {
  admin = await createUser("Norma", "admin");
  student = await createUser("Lucía", "client").catch(() => createUser("Lucia", "client"));
});
test.beforeEach(async ({ page }) => {
  await signIn(page, admin.email);
  await expect(page).toHaveURL(/\/admin$/);
});

test("crea un curso completo, con vídeo y guía, y lo encuentra", async ({ page }) => {
  await page.goto("/admin/cursos");
  await add(page, "curso", course);
  await page.getByLabel("Precio en euros", { exact: true }).fill("gratis");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Escribe un precio como 120 o 49,90.")).toBeVisible();
  await expect(page.getByLabel("Precio en euros", { exact: true })).toHaveValue("gratis");
  await page.getByLabel("Precio en euros", { exact: true }).fill("120,50");
  await page.getByLabel("Precio al mes en euros").fill("25");
  await publish(page);
  await expect(page.getByLabel("Precio al mes en euros")).toHaveValue("25");
  await expect(page.getByLabel("Precio en euros", { exact: true })).toHaveValue("120,50");

  await page.getByLabel("Subir una imagen").setInputFiles("public/marca/emblema.webp");
  await page.getByRole("button", { name: "Subir imagen" }).click();
  await expect(page.getByRole("img", { name: `Imagen de ${course}` })).toHaveJSProperty("complete", true);

  await add(page, "nivel", "Nivel 1");
  await expect(page.getByLabel("Publicado")).not.toBeChecked();
  await publish(page);
  const levelUrl = page.url();
  await add(page, "práctica", "Esmaltado clásico");
  await publish(page);
  await page.goto(levelUrl);
  await add(page, "módulo", "Módulo 1");
  await publish(page);
  await add(page, "clase", "Higiene");
  await page.getByLabel("Contenido de la clase").fill("Lávate las manos.");
  await publish(page);
  await expect(page.getByLabel("Contenido de la clase")).toHaveValue("Lávate las manos.");

  await page.getByLabel("Subir una guía").setInputFiles({ name: "notas.docx", mimeType: "application/msword", buffer: PDF });
  await page.getByRole("button", { name: "Subir guía" }).click();
  await expect(page.getByText("Ese tipo de archivo no se admite. Usa PDF.")).toBeVisible();
  await page.getByLabel("Subir una guía").setInputFiles({ name: "desinfección.pdf", mimeType: "application/pdf", buffer: PDF });
  await page.getByRole("button", { name: "Subir guía" }).click();
  await expect(page.getByText("Archivo guardado.")).toBeVisible();
  const guide = page.getByRole("listitem").filter({ hasText: "notas" });
  expect((await page.request.get((await guide.getByRole("link", { name: "Abrir" }).getAttribute("href"))!)).headers()["content-type"]).toBe("application/pdf");

  const link = page.getByRole("button", { name: "Añadir enlace" });
  await page.getByLabel("Enlace a un vídeo").fill("https://youtu.be/abc");
  await page.locator("form").filter({ has: link }).getByLabel("Título").fill("Paso a paso");
  await link.click();
  await expect(page.getByText("Vídeo añadido.")).toBeVisible();
  await page.getByRole("button", { name: "Eliminar Paso a paso" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(page.getByRole("button", { name: "Eliminar Paso a paso" })).toHaveCount(0);

  await page.goto("/admin");
  await page.getByLabel("Buscar contenido o clientes").fill(`HIGIENE ${stamp}`);
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByRole("link", { name: "Higiene" })).toBeVisible();
});

test("ordena los niveles", async ({ page }) => {
  await page.goto("/admin/cursos");
  await page.getByRole("link", { name: course }).click();
  await expect(page.getByRole("heading", { level: 1, name: course })).toBeVisible();
  const courseUrl = page.url();
  await add(page, "nivel", "Nivel 2");
  await page.goto(courseUrl);
  await page.getByRole("button", { name: "Subir Nivel 2" }).click();
  await expect(page.getByRole("button", { name: "Subir Nivel 2" })).toBeDisabled();
});

test("da acceso, valora la práctica y genera el certificado", async ({ page }) => {
  await page.goto(`/admin/clientes?q=prueba${stamp}`);
  await page.getByRole("link", { name: /^Luc/ }).click();
  await page.getByLabel("Dar acceso a").selectOption({ label: `${course} (curso completo)` });
  await page.getByRole("button", { name: "Dar acceso" }).click();
  await expect(page.getByText("Vigente")).toBeVisible();

  // Lo que haría la alumna, con su propia cuenta y sus permisos.
  const own = createClient<Database>(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  await own.auth.signInWithPassword({ email: student.email, password: PASSWORD });
  const { data: practice } = await own.from("practices").select("id, level_id, levels(modules(lessons(id)))").eq("published", true).single().throwOnError();
  await own.from("lesson_progress").insert({ user_id: student.id, lesson_id: practice!.levels.modules[0].lessons[0].id }).throwOnError();
  const path = `${student.id}/${practice!.id}/foto.webp`;
  expect((await own.storage.from("practice-files").upload(path, readFileSync("public/marca/emblema.webp"), { contentType: "image/webp" })).error).toBeNull();
  const submission = crypto.randomUUID();
  await own.from("practice_submissions").insert({ id: submission, practice_id: practice!.id, user_id: student.id, note: "Mi primera práctica" }).throwOnError();
  await own.from("submission_files").insert({ submission_id: submission, storage_path: path }).throwOnError();

  await page.goto(`/admin/entregas?q=${stamp}`);
  await page.getByRole("link", { name: /Esmaltado clásico/ }).click();
  await expect(page.getByText("Mi primera práctica")).toBeVisible();
  await expect.poll(() => page.getByRole("img", { name: "Archivo 1" }).evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await page.getByLabel("No aprobada").check();
  await page.getByRole("button", { name: "Guardar valoración" }).click();
  await expect(page.getByText("Explica qué tiene que mejorar")).toBeVisible();
  await page.getByLabel("Aprobada", { exact: true }).check();
  await page.getByLabel("Nota de 0 a 100").fill("92");
  await page.getByRole("button", { name: "Guardar valoración" }).click();
  await expect(page.getByText("Valoración guardada.")).toBeVisible();

  await page.getByLabel("Nombre en el certificado").fill("Lucía Muñoz");
  await page.getByRole("button", { name: "Generar certificado" }).click();
  await expect(page.getByRole("link", { name: "Abrir PDF de Lucía Muñoz" })).toBeVisible();
  await page.goto(`/admin/certificados?q=munoz ${stamp}`);
  const href = await page.getByRole("link", { name: "Abrir PDF de Lucía Muñoz" }).getAttribute("href");
  const pdf = await page.request.get(href!);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");

  await page.goto(`/admin/entregas/${submission}`);
  await page.getByLabel("No aprobada").check();
  await page.getByLabel("Comentario para la alumna").fill("Repite el esmaltado.");
  await page.getByRole("button", { name: "Guardar valoración" }).click();
  await expect(page.getByText("Ya tiene el certificado de este nivel.")).toBeVisible();
});

test("gestiona artículos sin pisar las unidades vendidas", async ({ page }) => {
  await page.goto("/admin/articulos");
  await add(page, "artículo", `Lima ${stamp}`);
  await page.getByLabel("Unidades disponibles").fill("10");
  await publish(page);
  const id = page.url().split("/").pop()!;
  await db.from("products").update({ stock: 7 }).eq("id", id).throwOnError();
  await page.getByLabel("Descripción").fill("Grano fino");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByLabel("Unidades disponibles")).toHaveValue("7");
  await page.getByRole("button", { name: "Eliminar artículo" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(page).toHaveURL(/\/admin\/articulos$/);
  await expect(page.getByText(`Lima ${stamp}`)).toHaveCount(0);
});

test("prepara pedidos y atiende consultas", async ({ page }) => {
  await db.from("orders").insert({
    customer_email: student.email, user_id: student.id, status: "paid", total_cents: 900,
    shipping: { name: "Lucía", phone: null, address: { line1: "Calle Mayor 1", line2: null, city: "Madrid", state: null, postal_code: "28001", country: "ES" } },
  }).throwOnError();
  await page.goto(`/admin/pedidos?q=${stamp}`);
  await expect(page.getByText("28001 Madrid")).toBeVisible();
  await page.getByRole("button", { name: "Marcar como enviado" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Marcar como enviado" }).click();
  await expect(page.getByText("Ningún pedido coincide.")).toBeVisible();

  await db.from("contact_requests").insert({ name: `Ana ${stamp}`, email: "ana@test.local", message: "¿Cuánto cuesta?" }).throwOnError();
  await page.goto("/admin/consultas");
  const request = page.getByRole("listitem").filter({ hasText: `Ana ${stamp}` });
  await request.getByRole("button", { name: "Marcar como atendida" }).click();
  await expect(request).toHaveCount(0);
});

test("invita, edita y elimina clientes", async ({ page }) => {
  await page.goto("/admin/clientes/nuevo");
  await page.getByLabel("Nombre y apellidos").fill("Eva Nueva");
  await page.getByLabel("Correo").fill(student.email);
  await page.getByRole("button", { name: "Enviar invitación" }).click();
  await expect(page.getByText("Ya hay una cuenta con ese correo.")).toBeVisible();
  const email = `eva-${stamp}@test.local`;
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Teléfono (opcional)").fill("600 100 200");
  await page.getByRole("button", { name: "Enviar invitación" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Eva Nueva" })).toBeVisible();
  await expect(page.getByLabel("Teléfono (opcional)")).toHaveValue("600 100 200");
  const mail = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
  expect(mail.messages[0].Subject).toContain("Tu cuenta en");

  await page.getByLabel("Correo").fill(`eva2-${stamp}@test.local`);
  await page.getByRole("button", { name: "Guardar datos" }).click();
  await expect(page.getByText("Datos guardados.")).toBeVisible();
  await expect(page.getByLabel("Correo")).toHaveValue(`eva2-${stamp}@test.local`);

  // Con una cuota en marcha la cuenta no se puede eliminar.
  const { data: target } = await db.from("courses").select("id").eq("title", course).single().throwOnError();
  const { data: quota } = await db.from("subscriptions").insert({
    user_id: student.id, customer_email: student.email, description: "Manicura", course_id: target!.id, amount_cents: 2500, status: "active",
  }).select("id").single().throwOnError();
  await db.from("access_grants").insert({ user_id: student.id, course_id: target!.id, subscription_id: quota!.id }).throwOnError();
  await page.goto(`/admin/clientes/${student.id}`);
  await expect(page.getByText("sin fecha de fin. Cuota mensual.")).toBeVisible();
  await page.getByRole("button", { name: "Eliminar cuenta" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar cuenta" }).click();
  await expect(page.getByText("Tiene una cuota mensual en marcha.")).toBeVisible();
  await db.from("subscriptions").update({ status: "cancelled" }).eq("id", quota!.id).throwOnError();
  await page.goto(`/admin/clientes/${student.id}`);
  await page.getByRole("button", { name: "Eliminar cuenta" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar cuenta" }).click();
  await expect(page).toHaveURL(/\/admin\/clientes$/);
  const { data: left } = await db.storage.from("practice-files").list(student.id);
  expect(left).toEqual([]);
  const { data: certificate } = await db.from("certificates").select("user_id").eq("student_name", "Lucía Muñoz").order("issued_at", { ascending: false }).limit(1).single().throwOnError();
  expect(certificate!.user_id).toBeNull();
});

test("una alumna no abre ninguna página del panel", async ({ page, browser }) => {
  const other = await createUser("Clara", "client");
  const guest = await (await browser.newContext()).newPage();
  await signIn(guest, other.email);
  await expect(guest).toHaveURL(/\/alumna$/);
  for (const path of ["cursos", "clientes", `clientes/${other.id}`, "entregas", "certificados", "articulos", "pedidos", "consultas", "buscar?q=a"]) {
    expect((await guest.goto(`/admin/${path}`))?.status(), path).toBe(404);
  }
  await page.goto("/admin/cursos");
  await page.getByRole("link", { name: course }).click();
  await expect(page.getByText("Quien ya lo ha comprado lo conserva.")).toBeVisible();
  await page.getByRole("button", { name: "Eliminar curso" }).click();
  await expect(page.getByRole("dialog")).toContainText("1 clase con sus vídeos y guías");
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(page).toHaveURL(/\/admin\/cursos$/);
});
