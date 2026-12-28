import { createHmac } from "node:crypto";
import { isIPv6 } from "node:net";

/**
 * Huella de la conexión de quien visita, para limitar envíos sin guardar su dirección.
 * En IPv6 cuenta la red (/64), porque un mismo equipo cambia de dirección dentro de ella.
 * Vercel escribe `x-forwarded-for` y descarta lo que mande el navegador.
 */
export function originFingerprint(forwardedFor: string | null, secret: string): string | undefined {
  const address = forwardedFor?.split(",")[0].trim();
  if (!address) return undefined;
  return createHmac("sha256", secret).update(network(address)).digest("hex");
}

function network(address: string) {
  if (!isIPv6(address) || address.includes(".")) return address;
  const [head, tail] = address.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = tail === undefined ? left : [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}
