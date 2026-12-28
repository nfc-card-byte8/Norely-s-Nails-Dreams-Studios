import { expect, it } from "vitest";
import { countUnits, parseCart, withQuantity } from "./cart";

it("ignora una cesta guardada que no es válida", () => {
  expect(parseCart(null)).toEqual({});
  expect(parseCart("no es json")).toEqual({});
  expect(parseCart("[1,2]")).toEqual({});
  expect(parseCart('{"a":2,"b":-1,"c":1.5,"d":"3","e":999}')).toEqual({ a: 2 });
});

it("cambia, limita y quita unidades", () => {
  expect(withQuantity({ a: 1 }, "b", 2)).toEqual({ a: 1, b: 2 });
  expect(withQuantity({ a: 1 }, "a", 0)).toEqual({});
  expect(withQuantity({}, "a", 500)).toEqual({ a: 20 });
  expect(countUnits({ a: 1, b: 2 })).toBe(3);
});
