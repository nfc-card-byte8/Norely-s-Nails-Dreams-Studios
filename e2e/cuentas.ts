import type { Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) {
  throw new Error("Estas pruebas crean cuentas: solo se ejecutan contra Supabase en local.");
}
export const db = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
export const PASSWORD = "Una-clave-larga-7";
export const unique = (name: string) => `${name}-${Date.now()}@test.local`;

export async function createUser(role: "client" | "admin" | "support") {
  const email = unique(role);
  const { data, error } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const update = await db.from("profiles").update({ role }).eq("id", data.user.id);
  if (update.error) throw update.error;
  return email;
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/entrar");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}
