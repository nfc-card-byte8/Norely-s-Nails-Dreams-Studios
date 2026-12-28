import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) {
  throw new Error("Estas pruebas crean cuentas: solo se ejecutan contra Supabase en local.");
}
const db = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const PASSWORD = "Una-clave-larga-7";

async function enter(page: Page, role: "client" | "support") {
  const email = `${role}-${Date.now()}@test.local`;
  const { data, error } = await db.auth.admin.createUser({
    email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: `Prueba ${role}` },
  });
  if (error) throw error;
  await db.from("profiles").update({ role }).eq("id", data.user.id).throwOnError();
  await page.goto("/entrar");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(role === "client" ? /\/alumna$/ : /\/soporte$/);
}

test("una alumna avisa, soporte responde y la incidencia se resuelve y se reabre", async ({ page, browser }) => {
  const subject = `El vídeo 100% negro ${Date.now()}`;
  await enter(page, "client");
  await page.goto("/ayuda");
  await page.getByLabel("¿Sobre qué es?").selectOption("payments");
  await page.getByLabel("Resumen").fill("  a ");
  await page.getByLabel("¿Qué ha pasado?").fill("Se queda en negro");
  await page.getByRole("button", { name: "Enviar a soporte" }).click();
  await expect(page.getByText("Resume el problema en unas palabras.")).toBeVisible();
  await expect(page.getByLabel("¿Sobre qué es?")).toHaveValue("payments");
  await page.getByLabel("Resumen").fill(subject);
  await page.getByRole("button", { name: "Enviar a soporte" }).click();
  await expect(page.getByRole("heading", { name: subject })).toBeVisible();

  const support = await (await browser.newContext()).newPage();
  await enter(support, "support");
  for (const path of ["/soporte/incidencias", "/soporte/errores"]) {
    await support.goto(path);
    await expect(support).toHaveURL(/\/soporte$/);
  }
  await support.getByLabel("Clave de soporte").fill(process.env.SUPPORT_ACCESS_KEY!);
  await support.getByRole("button", { name: "Abrir soporte" }).click();
  await expect(support.getByText("Todos los servicios responden.")).toBeVisible();

  await support.getByRole("link", { name: "Incidencias", exact: true }).click();
  await support.getByLabel("Buscar").fill("100% NEGRO");
  await support.getByRole("button", { name: "Buscar" }).click();
  await support.getByRole("link", { name: subject }).click();
  await support.getByLabel("Respuesta").fill("Mirar el archivo original");
  await support.getByLabel("Nota interna").check();
  await support.getByRole("button", { name: "Enviar" }).click();
  await expect(support.getByRole("listitem").filter({ hasText: "Mirar el archivo original" })).toContainText("Nota interna");
  await expect(support.getByLabel("Respuesta")).toHaveValue("");
  await support.getByLabel("Respuesta").fill("Ya funciona");
  await support.getByRole("button", { name: "Enviar" }).click();
  await expect(support.getByRole("listitem").filter({ hasText: "Ya funciona" })).toContainText("Soporte");
  await support.getByLabel("Estado").selectOption("resolved");
  await support.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(support.getByRole("button", { name: "Guardar cambios" })).toBeEnabled();

  await page.reload();
  await expect(page.getByText("Ya funciona")).toBeVisible();
  await expect(page.getByText("Resuelta.")).toBeVisible();
  await expect(page.getByText("Mirar el archivo original")).toHaveCount(0);
  await page.getByLabel("Añadir un mensaje").fill("Sigue igual");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Abierta.")).toBeVisible();
});

test("un error del servidor aparece en soporte y se marca como resuelto", async ({ page }) => {
  const id = (await db.from("support_tickets").insert({ subject: "Aviso de prueba", description: "x" }).select("id").single().throwOnError()).data.id;
  await enter(page, "support");
  await page.getByLabel("Clave de soporte").fill(process.env.SUPPORT_ACCESS_KEY!);
  await page.getByRole("button", { name: "Abrir soporte" }).click();
  await expect(page.getByRole("heading", { name: "Estado de la app" })).toBeVisible();

  await page.goto(`/soporte/incidencias/${id}`);
  await page.locator("aside input[name=ticket]").evaluate((input: HTMLInputElement) => { input.value = "roto"; });
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("link", { name: "Avisar a soporte" })).toHaveAttribute("href", /codigo=/);

  await page.goto("/soporte/errores");
  const row = page.getByRole("listitem").filter({ hasText: "/soporte/incidencias/[id]" });
  await expect(row).toHaveCount(1);
  await row.getByRole("button", { name: "Marcar como resuelto" }).click();
  await expect(row).toHaveCount(0);
  await page.getByRole("link", { name: "Ver los resueltos" }).click();
  await expect(row).toHaveCount(1);
});
