import { z } from "zod";

const optional = z.string().nullish();
const schema = z.object({
  name: optional,
  phone: optional,
  address: z
    .object({ line1: optional, line2: optional, city: optional, state: optional, postal_code: optional, country: optional })
    .nullish(),
});

/** Líneas de la dirección de envío tal como la guarda el pago; vacío si aún no hay. */
export function shippingLines(value: unknown): string[] {
  const { data } = schema.safeParse(value);
  if (!data) return [];
  const a = data.address;
  return [
    data.name, a?.line1, a?.line2, [a?.postal_code, a?.city].filter(Boolean).join(" "), a?.state, a?.country,
    data.phone && `Teléfono: ${data.phone}`,
  ].filter((line): line is string => Boolean(line));
}
