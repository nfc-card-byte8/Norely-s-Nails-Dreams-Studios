"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

const digest = (value: string) => createHash("sha256").update(value).digest();

export async function unlockSupport(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const user = await requireRole(["support", "admin"], "/soporte");
  const expected = process.env.SUPPORT_ACCESS_KEY;
  if (!expected || !process.env.SUPABASE_SECRET_KEY) {
    return { error: "Falta configurar la clave de soporte en el servidor." };
  }
  const given = form.get("clave");
  const ok = typeof given === "string" && timingSafeEqual(digest(given.trim()), digest(expected));

  // La base de datos cuenta los fallos y guarda el desbloqueo de esta sesión.
  const { data, error } = await createAdminClient().rpc("register_support_attempt", {
    p_user: user.id,
    p_session: user.sessionId,
    p_ok: ok,
  });
  if (error) throw error;
  if (data === "ok") redirect("/soporte");
  if (data === "locked") return { error: "Demasiados intentos. Espera 15 minutos y prueba otra vez." };
  return { error: "Esa clave no es correcta." };
}
