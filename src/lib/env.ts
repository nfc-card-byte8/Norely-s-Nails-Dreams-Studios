/** Variables públicas. Son nulas hasta que se conecta un proyecto de Supabase. */
export const supabaseEnv =
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ? {
        url: process.env.NEXT_PUBLIC_SUPABASE_URL,
        key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      }
    : null;

export function requireSupabaseEnv() {
  if (!supabaseEnv) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ver .env.example)",
    );
  }
  return supabaseEnv;
}
