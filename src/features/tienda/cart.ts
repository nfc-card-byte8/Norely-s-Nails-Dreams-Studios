/** Contenido de la cesta: unidades por artículo. Vive en el navegador; el precio nunca sale de aquí. */
export type Cart = Record<string, number>;

export const MAX_UNITS = 20;

/** Lee lo guardado y descarta lo que no sea una cesta válida. */
export function parseCart(raw: string | null): Cart {
  try {
    const data: unknown = JSON.parse(raw ?? "{}");
    if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data).filter(
        (entry): entry is [string, number] => Number.isInteger(entry[1]) && entry[1] > 0 && entry[1] <= MAX_UNITS,
      ),
    );
  } catch {
    return {};
  }
}

/** Fija las unidades de un artículo; con cero lo quita. */
export function withQuantity(cart: Cart, id: string, quantity: number): Cart {
  const next = { ...cart };
  if (quantity > 0) next[id] = Math.min(quantity, MAX_UNITS);
  else delete next[id];
  return next;
}

export function countUnits(cart: Cart) {
  return Object.values(cart).reduce((sum, n) => sum + n, 0);
}
