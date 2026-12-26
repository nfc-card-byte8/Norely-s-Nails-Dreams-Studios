import { expect, it } from "vitest";
import { formatPrice, formatPrices } from "./format";

it("muestra el precio o «A consultar»", () => {
  expect(formatPrice(null)).toBe("A consultar");
  expect(formatPrice(12950).replace(/\s/g, " ")).toBe("129,50 €");
});

it("junta el pago único y la cuota mensual", () => {
  const plain = (...args: Parameters<typeof formatPrices>) => formatPrices(...args).replace(/\s/g, " ");
  expect(plain(null, null)).toBe("A consultar");
  expect(plain(12000, null)).toBe("120,00 €");
  expect(plain(null, 2500)).toBe("25,00 € al mes");
  expect(plain(12000, 2500)).toBe("120,00 € o 25,00 € al mes");
});
