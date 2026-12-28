"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { formValues, type FormState } from "../form-state";
import { adminClient, failed } from "../server";
import { certificatePdf } from "./pdf";

type Db = Awaited<ReturnType<typeof adminClient>>["db"];

/** Emite el certificado de un nivel o un curso. La base de datos comprueba que esté todo aprobado. */
export async function issueCertificate(userId: string, kind: "level" | "course", targetId: string, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminClient();
  const values = formValues(form);
  const parsed = z.object({
    student_name: z.string().min(2, "Escribe el nombre y los apellidos.").max(120, "El nombre es demasiado largo."),
  }).safeParse(values);
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };

  const candidates = await db.rpc("certificate_candidates", { p_user: userId });
  if (candidates.error) return failed(candidates.error, values);
  const match = candidates.data.find((c) => (kind === "level" ? c.level_id : c.course_id) === targetId);
  if (!match) return { error: "Ya tiene este certificado o le falta alguna práctica por aprobar.", values };

  const { data, error } = await db.from("certificates")
    .insert({
      user_id: userId,
      level_id: kind === "level" ? targetId : null,
      course_id: kind === "course" ? targetId : null,
      student_name: parsed.data.student_name,
      title: match.title,
    })
    .select("id").single();
  if (error?.code === "23505" || error?.code === "23514") {
    return { error: "Ya tiene este certificado o le falta alguna práctica por aprobar.", values };
  }
  if (error) return failed(error, values);
  const result = await writePdf(db, data.id);
  revalidatePath("/", "layout");
  return result;
}

async function writePdf(db: Db, id: string): Promise<FormState> {
  const { data: c, error } = await db.from("certificates").select("*").eq("id", id).single();
  if (error) return failed(error);
  if (!c.user_id) return { error: "La cuenta de esta alumna ya no existe." };
  try {
    const bytes = await certificatePdf({
      studentName: c.student_name, title: c.title, code: c.code, issuedAt: c.issued_at, scope: c.course_id ? "course" : "level",
    });
    const path = `${c.user_id}/${c.id}.pdf`;
    const upload = await db.storage.from("certificates").upload(path, bytes, { contentType: "application/pdf", upsert: true });
    if (upload.error) throw upload.error;
    const update = await db.from("certificates").update({ storage_path: path }).eq("id", id);
    if (update.error) throw update.error;
    return { done: "Certificado creado." };
  } catch (cause) {
    console.error("PDF del certificado:", cause);
    return { error: "El certificado está emitido, pero no se ha podido crear el PDF. Pulsa «Crear PDF» para repetirlo." };
  }
}

export async function retryPdf(id: string): Promise<FormState> {
  const { db } = await adminClient();
  const result = await writePdf(db, id);
  revalidatePath("/", "layout");
  return result;
}

export async function revokeCertificate(id: string): Promise<FormState> {
  const { db } = await adminClient();
  const { error } = await db.from("certificates")
    .update({ revoked_at: new Date().toISOString() }).eq("id", id).is("revoked_at", null);
  if (error) return failed(error);
  revalidatePath("/", "layout");
  return {};
}
