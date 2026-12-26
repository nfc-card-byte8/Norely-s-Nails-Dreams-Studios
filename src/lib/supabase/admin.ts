import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Cliente con la clave secreta: se salta todos los permisos de la base de datos.
 * Úsalo solo donde no haya sesión (webhook de Stripe) o tras comprobar el rol.
 */
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("Falta SUPABASE_SECRET_KEY (ver .env.example)");
  return createClient<Database>(requireSupabaseEnv().url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
