import "server-only";
import { supabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string | null;
  priceCents: number | null;
  currency: string;
  stock: number;
};

/** Artículos publicados, en el orden que fija administración. Con `slug`, solo ese. */
export async function getProducts(slug?: string): Promise<Product[]> {
  if (!supabaseEnv) return [];
  const supabase = await createClient();
  let query = supabase
    .from("products")
    .select("id, slug, name, description, image_path, price_cents, currency, stock")
    .eq("published", true)
    .order("position")
    .order("name");
  if (slug) query = query.eq("slug", slug);
  const { data, error } = await query;
  if (error) throw error;
  return data.map(({ image_path, price_cents, ...product }) => ({
    ...product,
    priceCents: price_cents,
    imageUrl: image_path && supabase.storage.from("public-media").getPublicUrl(image_path).data.publicUrl,
  }));
}
