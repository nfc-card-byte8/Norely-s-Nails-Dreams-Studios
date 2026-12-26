import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { supabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "./redirect";

export type CurrentUser = {
  id: string;
  sessionId: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
};

/** Quien visita, o null. Verifica la sesión y lee el rol de la base de datos. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!supabaseEnv) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, role")
    .eq("id", data.claims.sub)
    .maybeSingle();
  if (error) throw error;
  if (!profile) return null;

  return {
    id: profile.id,
    sessionId: data.claims.session_id,
    email: profile.email,
    fullName: profile.full_name,
    phone: profile.phone,
    role: profile.role,
  };
});

/**
 * Llámala al principio de cada página, acción y ruta privada. No basta con el
 * layout: Next.js no lo vuelve a ejecutar al navegar entre páginas.
 */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/entrar?next=${encodeURIComponent(next)}` : "/entrar");
  return user;
}

/** Como requireUser, y responde 404 si el rol no es uno de los indicados. */
export async function requireRole(roles: UserRole[], next?: string): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (!roles.includes(user.role)) notFound();
  return user;
}

/** ¿Esta sesión ha introducido la clave de soporte? */
export async function isSupportUnlocked(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("support_unlocked");
  if (error) throw error;
  return data === true;
}

/** Para todo lo que haya dentro de soporte: cuenta autorizada y clave introducida. */
export async function requireSupport(): Promise<CurrentUser> {
  const user = await requireRole(["support", "admin"], "/soporte");
  if (!(await isSupportUnlocked())) redirect("/soporte");
  return user;
}
