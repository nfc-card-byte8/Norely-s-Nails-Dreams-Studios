/**
 * Dirección pública de la web, sin barra final. Manda NEXT_PUBLIC_SITE_URL; si falta,
 * en Vercel se usa el dominio de producción del proyecto. Solo para el servidor.
 */
export function siteUrl(env: Record<string, string | undefined> = process.env) {
  const configured = env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
