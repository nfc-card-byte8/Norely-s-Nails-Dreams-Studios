import "server-only";
import { cache } from "react";
import { supabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Dirección pública de una imagen del depósito public-media. */
export function mediaUrl(path: string) {
  return `${supabaseEnv?.url}/storage/v1/object/public/public-media/${path.split("/").map(encodeURIComponent).join("/")}`;
}

// Se filtra por `published` en cada nivel porque administración también puede leer los borradores.

export async function listCourses() {
  if (!supabaseEnv) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, slug, title, summary, cover_path, price_cents, monthly_price_cents, currency, levels(id, title)")
    .eq("published", true)
    .eq("levels.published", true)
    .order("position")
    .order("position", { referencedTable: "levels" });
  if (error) throw error;
  return data;
}

export const getCourse = cache(async (slug: string) => {
  if (!supabaseEnv) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select(
      `id, slug, title, summary, description, cover_path, price_cents, monthly_price_cents, currency,
       levels(id, title, summary, price_cents, monthly_price_cents, currency,
         modules(id, title, summary, price_cents, monthly_price_cents, currency,
           lessons(id, title)))`,
    )
    .eq("slug", slug)
    .eq("published", true)
    .eq("levels.published", true)
    .eq("levels.modules.published", true)
    .eq("levels.modules.lessons.published", true)
    .order("position", { referencedTable: "levels" })
    .order("position", { referencedTable: "levels.modules" })
    .order("position", { referencedTable: "levels.modules.lessons" })
    .maybeSingle();
  if (error) throw error;
  return data;
});
