"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { formValues, type FormState } from "../form-state";
import { endOfDay } from "../parse";
import { adminClient, failed, isUuid } from "../server";

const client = z.object({
  full_name: z.string().min(2, "Escribe el nombre y los apellidos.").max(120, "El nombre es demasiado largo."),
  email: z.email("Escribe un correo válido, como nombre@correo.com.").toLowerCase(),
  phone: z.string().max(30, "El teléfono es demasiado largo.").transform((v) => v || null),
});
const TAKEN = { fields: { email: ["Ya hay una cuenta con ese correo."] } };

/** Crea la cuenta y envía un correo para que la persona elija su contraseña. */
export async function inviteClient(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminClient();
  const values = formValues(form);
  const parsed = client.safeParse(values);
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };
  const { full_name, email, phone } = parsed.data;

  const { data, error } = await createAdminClient().auth.admin.inviteUserByEmail(email, { data: { full_name } });
  if (error?.code === "email_exists") return { ...TAKEN, values };
  if (error || !data.user) {
    console.error("Invitación:", error);
    return { error: "No se ha podido enviar la invitación. Prueba otra vez en unos minutos.", values };
  }
  if (phone) {
    const update = await db.from("profiles").update({ phone }).eq("id", data.user.id);
    if (update.error) console.error("Teléfono sin guardar:", update.error);
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/clientes/${data.user.id}`);
}

export async function saveClient(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminClient();
  const values = formValues(form);
  const parsed = client.safeParse(values);
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };
  const { full_name, email, phone } = parsed.data;

  const current = await db.from("profiles").select("email").eq("id", id).single();
  if (current.error) return failed(current.error, values);
  if (email !== current.data.email.toLowerCase()) {
    // El correo es el de la cuenta: se cambia allí y la base de datos lo copia al perfil.
    const { error } = await createAdminClient().auth.admin.updateUserById(id, { email, email_confirm: true });
    if (error?.code === "email_exists") return { ...TAKEN, values };
    if (error) return failed(error, values);
  }
  const { error } = await db.from("profiles").update({ full_name, phone }).eq("id", id);
  if (error) return failed(error, values);
  revalidatePath("/admin", "layout");
  return { done: "Datos guardados." };
}

export async function saveRole(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { db, user } = await adminClient();
  const values = formValues(form);
  const parsed = z.object({ role: z.enum(["client", "admin", "support"]) }).safeParse(values);
  if (!parsed.success) return { error: "Elige un tipo de cuenta.", values };
  if (id === user.id) return { error: "No puedes cambiar tu propia cuenta. Pídeselo a otra persona de administración." };
  const { error } = await db.rpc("set_user_role", { p_user: id, p_role: parsed.data.role });
  if (error) return failed(error, values);
  revalidatePath("/admin", "layout");
  return { done: "Tipo de cuenta guardado." };
}

/** Acceso a mano: pagos en efectivo, por transferencia o becas. */
export async function grantAccess(userId: string, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminClient();
  const values = formValues(form);
  const [kind, target] = (values.target ?? "").split(":");
  if (!["course", "level", "module"].includes(kind) || !isUuid(target)) {
    return { fields: { target: ["Elige a qué quieres dar acceso."] }, values };
  }
  let expires_at: string | null = null;
  if (values.until) {
    expires_at = endOfDay(values.until);
    if (!expires_at || expires_at <= new Date().toISOString()) {
      return { fields: { until: ["Elige una fecha a partir de hoy."] }, values };
    }
  }
  const { error } = await db.from("access_grants").insert({
    user_id: userId,
    course_id: kind === "course" ? target : null,
    level_id: kind === "level" ? target : null,
    module_id: kind === "module" ? target : null,
    expires_at,
  });
  if (error) return failed(error, values);
  revalidatePath("/", "layout");
  return { done: "Acceso concedido." };
}

export async function revokeAccess(grantId: string): Promise<FormState> {
  const { db } = await adminClient();
  const { error } = await db.from("access_grants")
    .update({ revoked_at: new Date().toISOString() }).eq("id", grantId).is("revoked_at", null);
  if (error) return failed(error);
  revalidatePath("/", "layout");
  return {};
}

export async function deleteClient(id: string): Promise<FormState> {
  const { db } = await adminClient();
  const profile = await db.from("profiles").select("role").eq("id", id).single();
  if (profile.error) return failed(profile.error);
  if (profile.data.role === "admin") return { error: "Es una cuenta de administración. Cámbiala antes a cliente." };

  // La base de datos también lo impide, pero la baja de la cuenta no devuelve su mensaje.
  const { count, error: unread } = await db.from("subscriptions").select("*", { count: "exact", head: true })
    .eq("user_id", id).in("status", ["active", "past_due"]);
  if (unread) return failed(unread);
  if (count) return { error: "Tiene una cuota mensual en marcha. Cancélala antes en Stripe, o le seguiría cobrando." };

  // Las rutas se leen antes: al borrar la cuenta desaparecen sus entregas.
  const files = await db.from("submission_files").select("storage_path, practice_submissions!inner(user_id)")
    .eq("practice_submissions.user_id", id);
  if (files.error) return failed(files.error);
  const { error } = await createAdminClient().auth.admin.deleteUser(id);
  if (error) return failed(error);
  if (files.data.length > 0) {
    const left = await db.storage.from("practice-files").remove(files.data.map((f) => f.storage_path));
    if (left.error) console.error("Archivos sin borrar:", left.error);
  }
  revalidatePath("/", "layout");
  redirect("/admin/clientes");
}
