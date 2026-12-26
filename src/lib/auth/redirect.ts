import type { Database } from "@/lib/supabase/database.types";

export type UserRole = Database["public"]["Enums"]["user_role"];

/** Página de inicio de cada rol. */
export const areaHome: Record<UserRole, string> = {
  client: "/alumna",
  admin: "/admin",
  support: "/soporte",
};

/** Devuelve `value` solo si es una ruta interna; así nadie nos usa para saltar a otra web. */
export function safeNext(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;
  try {
    const base = "http://interno.invalid";
    const url = new URL(value, base);
    if (url.origin !== base) return null;
    const path = url.pathname + url.search + url.hash;
    return path.startsWith("//") ? null : path;
  } catch {
    return null;
  }
}
