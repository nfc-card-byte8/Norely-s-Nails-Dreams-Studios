import { expect, it } from "vitest";
import { originFingerprint } from "./origin";

const of = (address: string | null) => originFingerprint(address, "clave");

it("distingue conexiones y no enseña la dirección", () => {
  expect(of("203.0.113.7")).toBe(of("203.0.113.7, 10.0.0.1"));
  expect(of("203.0.113.7")).not.toBe(of("203.0.113.8"));
  expect(of("203.0.113.7")).not.toContain("203");
});

it("en IPv6 cuenta la red y no el equipo", () => {
  expect(of("2001:db8:1:2:a:b:c:d")).toBe(of("2001:0db8:0001:0002::9"));
  expect(of("2001:db8::1")).toBe(of("2001:db8:0:0:5::"));
  expect(of("2001:db8:1:2::1")).not.toBe(of("2001:db8:1:3::1"));
});

it("sin dirección no hay huella", () => {
  expect(of(null)).toBeUndefined();
  expect(of("")).toBeUndefined();
});
