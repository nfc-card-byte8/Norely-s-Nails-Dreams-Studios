import "server-only";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./form-state";

/** Comprueba que quien llama es administración y devuelve su cliente de datos. */
export async function adminClient() {
  const user = await requireRole(["admin"], "/admin");
  return { user, db: await createClient() };
}

/** El dato de una consulta, o la página de error si ha fallado. */
export function must<T>({ data, error }: { data: T; error: unknown }): NonNullable<T> {
  if (error) throw error;
  return data as NonNullable<T>;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** Para el [id] de una ruta: algo que no es un uuid es una página que no existe. */
export function uuidOr404(value: string) {
  if (!isUuid(value)) notFound();
  return value;
}

/** Respuesta de una acción cuando falla la base de datos. */
export function failed(error: { code?: string; message: string }, values?: FormState["values"]): FormState {
  switch (error.code) {
    case "P0002":
    case "PGRST116":
    case "23503":
      return { error: "Ese elemento ya no existe. Puede que se haya eliminado en otra ventana.", values };
    case "42501":
      return { error: "Tu cuenta no tiene permiso para hacer esto.", values };
    case "23001":
      // Cuotas en marcha: la base de datos ya lo explica en español.
      return { error: error.message, values };
  }
  console.error("Administración:", error);
  return { error: "No se ha podido guardar. Prueba otra vez en unos minutos.", values };
}

type Params = Record<string, string | string[] | undefined>;

/** Un parámetro de búsqueda de la dirección, siempre como texto. */
export function param(params: Params, name: string) {
  const value = params[name];
  return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 200) ?? "";
}

export const PAGE_SIZE = 30;

/** Número de página y su tramo de filas. */
export function pageRange(params: Params) {
  const page = Math.min(Math.max(1, Number.parseInt(param(params, "pagina"), 10) || 1), 10_000);
  return { page, from: (page - 1) * PAGE_SIZE, to: page * PAGE_SIZE - 1 };
}
