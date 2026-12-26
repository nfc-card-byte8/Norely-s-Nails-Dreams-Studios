import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) {
  throw new Error("Estas pruebas crean cuentas: solo se ejecutan contra Supabase en local.");
}
const db = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const PASSWORD = "Una-clave-larga-7";
const MAIL = "http://127.0.0.1:54324/api/v1";
const unique = (name: string) => `${name}-${Date.now()}@test.local`;

async function createUser(role: "client" | "admin" | "support") {
  const email = unique(role);
  const { data, error } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const update = await db.from("profiles").update({ role }).eq("id", data.user.id);
  if (update.error) throw update.error;
  return email;
}

async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/entrar");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function mailLink(email: string, text: string) {
  let link = "";
  await expect(async () => {
    const list = await (await fetch(`${MAIL}/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    for (const { ID } of list.messages) {
      const { HTML } = await (await fetch(`${MAIL}/message/${ID}`)).json();
      if (HTML.includes(text)) link = HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&");
    }
    expect(link).not.toBe("");
  }).toPass({ timeout: 10_000 });
  return link;
}

test("registro, confirmación por correo, salida y contraseña nueva", async ({ page }) => {
  const email = unique("alumna");
  await page.goto("/registro");
  await page.getByLabel("Nombre y apellidos").fill("Lucía Prueba");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill("corta");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText("La contraseña necesita al menos 8 caracteres.")).toBeVisible();
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText(`Revisa tu correo ${email}`)).toBeVisible();

  await signIn(page, email);
  await expect(page.getByText("Confirma tu correo antes de entrar.")).toBeVisible();

  const link = await mailLink(email, "Confirmar mi correo");
  // Abrir el enlace no lo gasta: lo hace el botón.
  await fetch(link);
  await page.goto(link);
  await page.getByRole("button", { name: "Activar mi cuenta" }).click();
  await expect(page).toHaveURL(/\/alumna$/);
  await expect(page.getByRole("heading", { name: "Hola, Lucía" })).toBeVisible();

  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page.getByRole("link", { name: "Entrar" })).toBeVisible();
  await page.goto(link);
  await page.getByRole("button", { name: "Activar mi cuenta" }).click();
  await expect(page.getByText("Ese enlace ya se ha usado o ha caducado.")).toBeVisible();

  await page.goto("/recuperar");
  await page.getByLabel("Correo").fill(email);
  await page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(page.getByText(`Si hay una cuenta con ${email}`)).toBeVisible();
  await page.goto(await mailLink(email, "Crear contraseña"));
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Contraseña nueva").fill("Otra-clave-larga-8");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page).toHaveURL(/\/alumna$/);

  await page.getByRole("button", { name: "Salir" }).click();
  await signIn(page, email);
  await expect(page.getByText("El correo o la contraseña no coinciden.")).toBeVisible();
  await signIn(page, email, "Otra-clave-larga-8");
  await expect(page).toHaveURL(/\/alumna$/);
});

test("sin sesión, las áreas privadas piden entrar", async ({ page }) => {
  for (const area of ["alumna", "admin", "soporte"]) {
    await page.goto(`/${area}`);
    await expect(page).toHaveURL(`/entrar?next=%2F${area}`);
  }
});

test("una alumna no entra en administración ni en soporte", async ({ page }) => {
  await signIn(page, await createUser("client"));
  await expect(page).toHaveURL(/\/alumna$/);
  for (const area of ["admin", "soporte"]) {
    expect((await page.goto(`/${area}`))?.status()).toBe(404);
  }
});

test("administración entra en su área", async ({ page }) => {
  await signIn(page, await createUser("admin"));
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText("Prácticas por valorar")).toBeVisible();
});

test("soporte necesita además la clave, y se bloquea tras 5 fallos", async ({ page, browser }) => {
  const email = await createUser("support");
  const tryKey = async (p: Page, key: string) => {
    await p.getByLabel("Clave de soporte").fill(key);
    await p.getByRole("button", { name: "Abrir soporte" }).click();
  };
  await signIn(page, email);
  await expect(page).toHaveURL(/\/soporte$/);
  await tryKey(page, "equivocada");
  await expect(page.getByText("Esa clave no es correcta.")).toBeVisible();
  await tryKey(page, process.env.SUPPORT_ACCESS_KEY!);
  await expect(page.getByText("La sección está abierta en esta sesión.")).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await signIn(other, email);
  for (let i = 0; i < 5; i++) {
    const answered = other.waitForResponse((r) => r.request().method() === "POST");
    await tryKey(other, `mala-${i}`);
    await answered;
    await expect(other.getByRole("button", { name: "Abrir soporte" })).toBeEnabled();
  }
  await tryKey(other, process.env.SUPPORT_ACCESS_KEY!);
  await expect(other.getByText("Demasiados intentos.")).toBeVisible();
});
