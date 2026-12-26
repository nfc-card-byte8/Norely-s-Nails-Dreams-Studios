"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getVideoEmbed } from "./data";
import { MAX_FILES, MAX_NOTE } from "./upload-rules";

export async function setLessonDone(lessonId: string, done: boolean): Promise<{ error?: string }> {
  const user = await requireRole(["client", "admin"], "/alumna");
  if (!z.uuid().safeParse(lessonId).success) return { error: "Esa clase no existe." };

  const supabase = await createClient();
  const row = { user_id: user.id, lesson_id: lessonId };
  const { error } = done
    ? await supabase.from("lesson_progress").upsert(row, { ignoreDuplicates: true })
    : await supabase.from("lesson_progress").delete().match(row);
  if (error) {
    if (error.code === "42501") return { error: "Tu pago no está al día, así que no se puede guardar el avance." };
    return { error: "No se ha guardado. Prueba otra vez." };
  }
  revalidatePath("/alumna", "layout");
  return {};
}

/** Enlace nuevo para un vídeo cuyo enlace ha vencido, o null si ya no hay acceso. */
export async function renewVideo(videoId: string): Promise<string | null> {
  await requireRole(["client", "admin"], "/alumna");
  if (!z.uuid().safeParse(videoId).success) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("lesson_videos").select("storage_path, external_url").eq("id", videoId).maybeSingle();
  return (data && (await getVideoEmbed(data))?.url) ?? null;
}

const submission = z.object({
  practiceId: z.uuid(),
  note: z.string().trim().max(MAX_NOTE),
  paths: z.array(z.string()).min(1).max(MAX_FILES),
});

export async function submitPractice(input: z.infer<typeof submission>): Promise<{ error?: string }> {
  await requireRole(["client", "admin"], "/alumna/practicas");
  const parsed = submission.safeParse(input);
  if (!parsed.success) return { error: "Revisa los archivos y el comentario." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_practice", {
    p_practice: parsed.data.practiceId,
    p_note: parsed.data.note,
    p_paths: parsed.data.paths,
  });
  if (error) {
    if (error.code === "42501") return { error: "Para entregar necesitas el pago al día y todas las clases del nivel hechas." };
    if (error.code === "23505") return { error: "Ya habías entregado esta práctica. Recarga la página para verla." };
    return { error: "No se ha podido entregar. Prueba otra vez en unos minutos." };
  }
  revalidatePath("/alumna", "layout");
  return {};
}
