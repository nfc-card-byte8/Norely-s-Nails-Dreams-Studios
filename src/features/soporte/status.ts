import "server-only";
import { supabaseEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site";

export type Check = { name: string; ok: boolean; detail: string };

const BUCKETS = ["public-media", "lesson-videos", "lesson-guides", "practice-files", "certificates"];
const TIMEOUT = 5000;

async function check(name: string, run: () => Promise<string>): Promise<Check> {
  const start = performance.now();
  try {
    const problem = await run();
    const ms = Math.round(performance.now() - start);
    return { name, ok: !problem, detail: problem || `Responde en ${ms} ms` };
  } catch {
    return { name, ok: false, detail: "No responde" };
  }
}

/** Comprueba los servicios en este momento. Llámala solo después de requireSupport. */
export function checkServices(): Promise<Check[]> {
  const admin = createAdminClient();
  return Promise.all([
    check("Base de datos", async () => {
      const { error } = await admin.from("courses").select("id").limit(1).abortSignal(AbortSignal.timeout(TIMEOUT));
      return error ? "No responde" : "";
    }),
    check("Cuentas y acceso", async () => {
      const response = await fetch(`${supabaseEnv!.url}/auth/v1/health`, {
        headers: { apikey: supabaseEnv!.key },
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT),
      });
      return response.ok ? "" : "No responde";
    }),
    check("Archivos", async () => {
      const { data, error } = await Promise.race([
        admin.storage.listBuckets(),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), TIMEOUT)),
      ]);
      if (error) return "No responde";
      const missing = BUCKETS.filter((id) => !data.some((bucket) => bucket.id === id));
      return missing.length ? `Faltan depósitos: ${missing.join(", ")}` : "";
    }),
  ]);
}

/** Solo dice si cada variable existe; el valor no sale del servidor. */
export function checkSettings(): Check[] {
  const present = (name: string, ok: boolean) => ({ name, ok, detail: ok ? "Configurado" : "Sin configurar" });
  return [
    present("Dirección pública de la web", !siteUrl().startsWith("http://localhost")),
    present("Cobros con Stripe", Boolean(process.env.STRIPE_SECRET_KEY)),
    present("Avisos de pago de Stripe", Boolean(process.env.STRIPE_WEBHOOK_SECRET)),
  ];
}
