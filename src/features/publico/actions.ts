"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { supabaseEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { contactSchema } from "./contact-schema";
import { originFingerprint } from "./origin";

export type ContactState = {
  error?: string;
  fields?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
  done?: boolean;
};

export async function sendContactRequest(_: ContactState, form: FormData): Promise<ContactState> {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  const values = {
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    course: text("course"),
    message: text("message"),
  };
  // Campo oculto a las personas: si llega relleno, es un programa.
  if (text("website")) return { done: true, values };

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };
  if (!supabaseEnv || !process.env.SUPABASE_SECRET_KEY) {
    return { error: "El formulario todavía no está activo. Vuelve a intentarlo más adelante.", values };
  }

  const db = createAdminClient();
  const { name, email, phone, course, message } = parsed.data;
  let courseId: string | undefined;
  if (course) {
    const { data } = await db.from("courses").select("id").eq("slug", course).eq("published", true).maybeSingle();
    courseId = data?.id;
  }
  const { data: saved, error } = await db.rpc("create_contact_request", {
    p_name: name,
    p_email: email,
    p_message: message,
    p_phone: phone || undefined,
    p_course: courseId,
    p_origin: originFingerprint((await headers()).get("x-forwarded-for"), process.env.SUPABASE_SECRET_KEY),
  });
  if (error) {
    console.error("create_contact_request", error);
    return { error: "No se ha podido enviar. Prueba otra vez en unos minutos.", values };
  }
  if (!saved) return { error: "Has enviado varias consultas seguidas. Espera una hora y prueba otra vez.", values };
  return { done: true, values };
}
