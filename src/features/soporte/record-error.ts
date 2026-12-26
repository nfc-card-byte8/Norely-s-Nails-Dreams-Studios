import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { redact } from "./redact";

/** Guarda un error del servidor para la sección «Errores». Nunca lanza otro. */
export async function recordError(error: unknown, route: string, kind: string) {
  if (!process.env.SUPABASE_SECRET_KEY) return;
  const { message, digest } = (typeof error === "object" && error !== null ? error : {}) as Record<string, unknown>;
  const text = redact(typeof message === "string" && message ? message : String(error));
  try {
    const { error: failed } = await createAdminClient().rpc("record_app_error", {
      p_fingerprint: createHash("sha256").update(`${kind}\n${route}\n${text}`).digest("hex"),
      p_message: text,
      p_route: route,
      p_kind: kind,
      p_digest: typeof digest === "string" ? digest : undefined,
    });
    if (failed) console.error("No se ha podido registrar el error:", failed.message);
  } catch (cause) {
    console.error("No se ha podido registrar el error:", cause);
  }
}
