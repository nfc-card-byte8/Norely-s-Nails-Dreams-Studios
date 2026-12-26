import { expect, it } from "vitest";
import { formatPrice } from "./format";

it("muestra el precio o «A consultar»", () => {
  expect(formatPrice(null)).toBe("A consultar");
  expect(formatPrice(12950).replace(/\s/g, " ")).toBe("129,50 €");
});
