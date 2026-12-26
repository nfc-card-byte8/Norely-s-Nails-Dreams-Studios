/** Un precio nulo todavía no está fijado: se muestra «A consultar». */
export function formatPrice(cents: number | null, currency = "eur") {
  if (cents === null) return "A consultar";
  return new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(cents / 100);
}
