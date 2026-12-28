import type { Database } from "@/lib/supabase/database.types";

export type ContentKind = Database["public"]["Enums"]["content_kind"];

/** Cómo se llama cada tipo y en qué página se edita. Vídeos y guías se editan en su clase. */
export const KINDS: Record<ContentKind, { label: string; path: string }> = {
  course: { label: "Curso", path: "/admin/cursos" },
  level: { label: "Nivel", path: "/admin/cursos/nivel" },
  module: { label: "Módulo", path: "/admin/cursos/modulo" },
  lesson: { label: "Clase", path: "/admin/cursos/clase" },
  video: { label: "Vídeo", path: "/admin/cursos/clase" },
  guide: { label: "Guía PDF", path: "/admin/cursos/clase" },
  practice: { label: "Práctica", path: "/admin/cursos/practica" },
  product: { label: "Artículo", path: "/admin/articulos" },
};
