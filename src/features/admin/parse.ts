import { z } from "zod";

/** «1.200,50», «120.5» o «45 €» en céntimos; vacío es null («A consultar»); NaN si no se entiende. */
export function parsePrice(text: string): number | null {
  let value = text.replace(/[\s€]/g, "");
  if (value === "") return null;
  if (value.includes(",")) value = value.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(value)) value = value.replaceAll(".", "");
  return /^\d{1,6}(\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : NaN;
}

export function priceInput(cents: number | null) {
  return cents === null ? "" : (cents / 100).toFixed(2).replace(".", ",").replace(",00", "");
}

/** Stripe no cobra menos de 50 céntimos. */
export const price = z
  .string()
  .transform(parsePrice)
  .refine((v) => v === null || !Number.isNaN(v), "Escribe un precio como 120 o 49,90.")
  .refine((v) => v === null || Number.isNaN(v) || v >= 50, "El precio mínimo es 0,50 €.");

export const title = z.string().min(1, "Escribe un título.").max(160, "Usa 160 caracteres como máximo.");
export const longText = z.string().max(20_000, "El texto es demasiado largo.");
export const summary = z.string().max(400, "Usa 400 caracteres como máximo.");

/** Una casilla solo llega en el formulario cuando está marcada. */
export const checkbox = z.string().optional().transform((v) => v === "on");

const DAY = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "Europe/Madrid" });

export function formatDate(iso: string) {
  return DAY.format(new Date(iso));
}

/** El último instante de un día («2027-03-28») en hora de Madrid. */
export function endOfDay(day: string) {
  // Prueba los dos desfases posibles (verano e invierno) y se queda con el que cuadra.
  for (const offset of ["+01:00", "+02:00"]) {
    const date = new Date(`${day}T23:59:59${offset}`);
    if (Number.isNaN(date.getTime())) return null;
    const local = date.toLocaleString("sv-SE", { timeZone: "Europe/Madrid" });
    if (local === `${day} 23:59:59`) return date.toISOString();
  }
  return null;
}
