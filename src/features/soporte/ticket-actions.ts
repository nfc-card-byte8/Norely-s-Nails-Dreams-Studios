"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSupport, requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { categoryLabels, hasKey, priorityLabels, statusLabels, type TicketCategory } from "./labels";

export type TicketFormState = {
  error?: string;
  fields?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
  /** Cambia con cada envío correcto, para vaciar el formulario. */
  sent?: number;
};

const FAILED = "No se ha podido enviar. Prueba otra vez en unos minutos.";
const LIMIT = "Has enviado muchos mensajes hoy. Podrás escribir de nuevo mañana.";

const id = z.uuid();
const body = z.string().min(1, "Escribe un mensaje.").max(4000, "El mensaje admite 4000 caracteres como máximo.");

function text(form: FormData, name: string) {
  const value = form.get(name);
  // Los saltos de línea de un formulario llegan como \r\n.
  return typeof value === "string" ? value.replaceAll("\r\n", "\n").trim() : "";
}

const failure = (error: { hint?: string | null }) => (error.hint === "ticket_limit" ? LIMIT : FAILED);

export async function createTicket(_: TicketFormState, form: FormData): Promise<TicketFormState> {
  await requireUser("/ayuda");
  const values = {
    category: text(form, "category"),
    subject: text(form, "subject"),
    description: text(form, "description"),
  };
  const parsed = z
    .object({
      category: z.custom<TicketCategory>((v) => hasKey(categoryLabels, v), "Elige una opción."),
      subject: z.string().min(3, "Resume el problema en unas palabras.").max(120, "El resumen admite 120 caracteres."),
      description: body,
    })
    .safeParse(values);
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.from("support_tickets").insert(parsed.data).select("id").single();
  if (error) return { error: failure(error), values };
  redirect(`/ayuda/${data.id}`);
}

async function addMessage(form: FormData, internal: boolean): Promise<TicketFormState> {
  const values = { body: text(form, "body") };
  const parsed = z.object({ ticket_id: id, body }).safeParse({ ticket_id: form.get("ticket"), ...values });
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };
  const supabase = await createClient();
  const { error } = await supabase.from("support_messages").insert({ ...parsed.data, internal });
  if (error) return { error: failure(error), values };
  revalidatePath(`/ayuda/${parsed.data.ticket_id}`);
  revalidatePath(`/soporte/incidencias/${parsed.data.ticket_id}`);
  return { sent: Date.now() };
}

export async function replyToTicket(_: TicketFormState, form: FormData): Promise<TicketFormState> {
  await requireUser("/ayuda");
  return addMessage(form, false);
}

export async function replyAsSupport(_: TicketFormState, form: FormData): Promise<TicketFormState> {
  await requireSupport();
  return addMessage(form, form.get("internal") === "on");
}

export async function updateTicket(form: FormData) {
  await requireSupport();
  const ticket = id.parse(form.get("ticket"));
  const status = form.get("status");
  const priority = form.get("priority");
  if (!hasKey(statusLabels, status) || !hasKey(priorityLabels, priority)) return;
  const supabase = await createClient();
  const { error } = await supabase.from("support_tickets").update({ status, priority }).eq("id", ticket);
  if (error) throw error;
  revalidatePath("/soporte", "layout");
}

export async function setErrorResolved(form: FormData) {
  await requireSupport();
  const fingerprint = z.string().min(1).parse(form.get("fingerprint"));
  const supabase = await createClient();
  const { error } = await supabase
    .from("app_errors")
    .update({ resolved_at: form.get("resolved") === "true" ? new Date().toISOString() : null })
    .eq("fingerprint", fingerprint);
  if (error) throw error;
  revalidatePath("/soporte", "layout");
}
