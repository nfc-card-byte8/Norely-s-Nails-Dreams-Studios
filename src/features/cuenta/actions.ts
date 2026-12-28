"use server";

import type { EmailOtpType } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { areaHome, safeNext } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { supabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  error?: string;
  fields?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
  done?: boolean;
};

const UNAVAILABLE = "Las cuentas todavía no están activas. Vuelve a intentarlo más adelante.";

const email = z.email("Escribe un correo válido, como nombre@correo.com.");
const password = z
  .string()
  .min(8, "La contraseña necesita al menos 8 caracteres.")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "La contraseña es demasiado larga.");

function text(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function authMessage(code: string | undefined) {
  switch (code) {
    case "invalid_credentials":
      return "El correo o la contraseña no coinciden.";
    case "email_not_confirmed":
      return "Confirma tu correo antes de entrar. Busca el mensaje que te enviamos al registrarte.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Has hecho demasiados intentos seguidos. Espera unos minutos y prueba otra vez.";
    case "weak_password":
      return "Esa contraseña es fácil de adivinar. Elige otra más larga o menos común.";
    case "same_password":
      return "Esa ya es tu contraseña. Elige una distinta.";
    default:
      return "No se ha podido completar. Prueba otra vez en unos minutos.";
  }
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = z
    .object({ email, password: z.string().min(1, "Escribe tu contraseña.") })
    .safeParse({ ...values, password: form.get("password") });
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };
  if (!supabaseEnv) return { error: UNAVAILABLE, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: authMessage(error.code), values };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")) ?? areaHome[profile?.role ?? "client"]);
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const values = { full_name: text(form, "full_name"), email: text(form, "email") };
  const parsed = z
    .object({
      full_name: z.string().min(2, "Escribe tu nombre y apellidos.").max(120, "El nombre es demasiado largo."),
      email,
      password,
    })
    .safeParse({ ...values, password: form.get("password") });
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };
  if (!supabaseEnv) return { error: UNAVAILABLE, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.full_name } },
  });
  // Si el correo ya existe respondemos igual, para no revelar quién tiene cuenta.
  if (error && error.code !== "user_already_exists") return { error: authMessage(error.code), values };
  return { done: true, values };
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = z.object({ email }).safeParse(values);
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };
  if (!supabaseEnv) return { error: UNAVAILABLE, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email);
  if (error) return { error: authMessage(error.code), values };
  return { done: true, values };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.object({ password }).safeParse({ password: form.get("password") });
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors };

  const user = await getCurrentUser();
  if (!user) return { error: "El enlace ha caducado. Pide uno nuevo desde «He olvidado mi contraseña»." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: authMessage(error.code) };
  // Quien tuviera la contraseña anterior deja de estar dentro.
  await supabase.auth.signOut({ scope: "others" });
  redirect(areaHome[user.role]);
}

const LINK_TYPES: EmailOtpType[] = ["email", "recovery", "email_change", "invite"];

/** Gasta el enlace de un correo y abre la sesión. */
export async function confirmLink(form: FormData) {
  const token_hash = text(form, "token_hash");
  const type = LINK_TYPES.find((t) => t === form.get("type"));
  if (supabaseEnv && token_hash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) {
      revalidatePath("/", "layout");
      redirect(safeNext(form.get("next")) ?? "/alumna");
    }
  }
  redirect("/entrar?enlace=caducado");
}

export async function signOut() {
  if (supabaseEnv) {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  revalidatePath("/", "layout");
  redirect("/");
}
