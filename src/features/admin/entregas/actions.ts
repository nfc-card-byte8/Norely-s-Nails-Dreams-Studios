"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { formValues, type FormState } from "../form-state";
import { adminClient, failed } from "../server";

const schema = z.object({
  status: z.enum(["approved", "rejected"], "Elige si está aprobada o no."),
  score: z.string()
    .regex(/^(\d{1,2}|100)?$/, "La nota va de 0 a 100, sin decimales.")
    .transform((v) => (v === "" ? null : Number(v))),
  feedback: z.string().max(5000, "El comentario es demasiado largo."),
}).refine((v) => v.status !== "rejected" || v.feedback !== "", {
  path: ["feedback"],
  error: "Explica qué tiene que mejorar para volver a entregarla.",
});

export async function reviewSubmission(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminClient();
  const values = formValues(form);
  const parsed = schema.safeParse(values);
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors, values };

  if (parsed.data.status === "rejected") {
    const current = await db.from("practice_submissions")
      .select("user_id, practices(level_id, levels(course_id))").eq("id", id).single();
    if (current.error) return failed(current.error, values);
    const { level_id, levels } = current.data.practices;
    const { count, error } = await db.from("certificates").select("*", { count: "exact", head: true })
      .eq("user_id", current.data.user_id).is("revoked_at", null)
      .or(`level_id.eq.${level_id},course_id.eq.${levels.course_id}`);
    if (error) return failed(error, values);
    if (count) return { error: "Ya tiene el certificado de este nivel. Anúlalo antes de cambiar la valoración.", values };
  }
  const { error } = await db.from("practice_submissions").update(parsed.data).eq("id", id);
  if (error?.code === "23505") return { error: "Hay otra entrega más reciente de esta práctica. Valora esa.", values };
  if (error) return failed(error, values);
  revalidatePath("/", "layout");
  return { done: "Valoración guardada. La alumna ya puede verla." };
}
