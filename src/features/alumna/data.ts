import "server-only";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { externalVideo, type VideoEmbed } from "./video";
import { buildCourse, type Course } from "./syllabus";

/** Margen para ver un vídeo largo con pausas. El reproductor pide otro enlace si vence. */
const VIDEO_URL_SECONDS = 2 * 60 * 60;

/** Temario publicado, más lo oculto que ya tenía pagado, con el avance y los módulos abiertos de quien está conectada. */
export async function getCourses(userId: string, slug?: string): Promise<Course[]> {
  const supabase = await createClient();
  let query = supabase
    .from("courses")
    .select(
      `id, slug, title, summary, position, published, price_cents, monthly_price_cents, currency,
       levels(id, title, summary, position, published, price_cents, monthly_price_cents, currency,
         modules(id, title, summary, position, published, price_cents, monthly_price_cents, currency,
           lessons(id, title, summary, position, published)))`,
    )
    .order("position");
  if (slug) query = query.eq("slug", slug);

  const [courses, progress, modules] = await Promise.all([
    query,
    supabase.from("lesson_progress").select("lesson_id").eq("user_id", userId),
    supabase.rpc("accessible_modules"),
  ]);
  if (courses.error) throw courses.error;
  if (progress.error) throw progress.error;
  if (modules.error) throw modules.error;

  const done = new Set(progress.data.map((p) => p.lesson_id));
  const open = new Set(modules.data);
  // Administración tiene abierto todo, también los borradores; aquí lo ve como una alumna.
  const keepHidden = (await getCurrentUser())?.role !== "admin";
  return courses.data
    .map((course) => buildCourse(course, done, open, keepHidden))
    .filter((course) => course.published || (keepHidden && course.open));
}

export type LessonVideo = { id: string; title: string; embed: VideoEmbed | null };

/** Dirección para reproducir un vídeo, o null si no se puede. La base de datos exige el pago al día. */
export async function getVideoEmbed(video: { storage_path: string | null; external_url: string | null }): Promise<VideoEmbed | null> {
  if (video.external_url) return externalVideo(video.external_url);
  if (!video.storage_path) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("lesson-videos").createSignedUrl(video.storage_path, VIDEO_URL_SECONDS);
  // Un archivo que falta no debe impedir ver el resto de la clase.
  if (error) {
    console.error("Vídeo sin enlace", video.storage_path, error.message);
    return null;
  }
  return { kind: "file", url: data.signedUrl };
}

/** Contenido de pago de una clase, o null si el pago no está al día. */
export async function getLessonContent(lessonId: string) {
  const supabase = await createClient();
  const access = await supabase.rpc("can_access_lesson", { p_lesson: lessonId });
  if (access.error) throw access.error;
  if (!access.data) return null;

  const [content, videos, guides] = await Promise.all([
    supabase.from("lesson_contents").select("body").eq("lesson_id", lessonId).maybeSingle(),
    supabase.from("lesson_videos").select("id, title, storage_path, external_url").eq("lesson_id", lessonId).order("position"),
    supabase.from("lesson_guides").select("id, title").eq("lesson_id", lessonId).order("position"),
  ]);
  if (content.error) throw content.error;
  if (videos.error) throw videos.error;
  if (guides.error) throw guides.error;

  return {
    body: content.data?.body.trim() ?? "",
    videos: await Promise.all(
      videos.data.map(async (video): Promise<LessonVideo> => ({ id: video.id, title: video.title, embed: await getVideoEmbed(video) })),
    ),
    guides: guides.data,
  };
}

/** Prácticas visibles, con las entregas de la alumna de la más reciente a la más antigua. */
export async function getPractices(userId: string, practiceId?: string) {
  const supabase = await createClient();
  let query = supabase
    .from("practices")
    .select(
      `id, title, instructions, position, published, level_id,
       levels(title, position, courses(title, position)),
       practice_submissions(id, status, score, feedback, note, created_at, reviewed_at, submission_files(id, storage_path))`,
    )
    .eq("practice_submissions.user_id", userId)
    .order("created_at", { referencedTable: "practice_submissions", ascending: false });
  if (practiceId) query = query.eq("id", practiceId);
  const { data, error } = await query;
  if (error) throw error;

  const order = (p: (typeof data)[number]) => [p.levels?.courses?.position ?? 0, p.levels?.position ?? 0, p.position];
  return data
    .filter((p) => p.published || p.practice_submissions.length > 0)
    .sort((a, b) => {
      const [x, y] = [order(a), order(b)];
      return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
    });
}

export type Practice = Awaited<ReturnType<typeof getPractices>>[number];
