/** Un precio nulo todavía no está fijado: se muestra «A consultar». */
export function formatPrice(cents: number | null, currency = "eur") {
  if (cents === null) return "A consultar";
  return new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(cents / 100);
}

/** Pago único, cuota mensual o las dos: «120,00 € o 25,00 € al mes». */
export function formatPrices(cents: number | null, monthlyCents: number | null, currency = "eur") {
  if (monthlyCents === null) return formatPrice(cents, currency);
  const monthly = `${formatPrice(monthlyCents, currency)} al mes`;
  return cents === null ? monthly : `${formatPrice(cents, currency)} o ${monthly}`;
}
