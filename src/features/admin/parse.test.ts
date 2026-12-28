import { describe, expect, it } from "vitest";
import { endOfDay, parsePrice, price, priceInput } from "./parse";

describe("parsePrice", () => {
  it.each([
    ["", null], ["120", 12000], ["49,90", 4990], ["49.9", 4990], ["1.200", 120000],
    ["1.200,50", 120050], ["45 €", 4500], ["19,99", 1999],
  ])("%j son %j céntimos", (text, cents) => expect(parsePrice(text)).toBe(cents));
  it.each(["gratis", "-5", "1,234", "12,5,0", "1e5"])("rechaza %j", (text) => expect(parsePrice(text)).toBeNaN());
  it("lo que se muestra se vuelve a leer igual", () => {
    for (const cents of [null, 50, 4990, 12000, 120050]) expect(parsePrice(priceInput(cents))).toBe(cents);
  });
  it("no admite menos de lo que Stripe cobra", () => {
    expect(price.safeParse("0,49").success).toBe(false);
    expect(price.safeParse("0").success).toBe(false);
    expect(price.safeParse("0,50").data).toBe(50);
  });
});

describe("endOfDay", () => {
  it("usa la hora de Madrid en invierno y en verano", () => {
    expect(endOfDay("2027-01-15")).toBe("2027-01-15T22:59:59.000Z");
    expect(endOfDay("2027-07-15")).toBe("2027-07-15T21:59:59.000Z");
  });
  it.each(["2027-02-30", "ayer", ""])("rechaza %j", (day) => expect(endOfDay(day)).toBeNull());
});
