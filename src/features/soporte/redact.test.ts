import { describe, expect, it } from "vitest";
import { redact } from "./redact";

describe("redact", () => {
  it.each([
    ["Ya existe lucia.p@correo.com", "Ya existe [correo]"],
    ["Key (email)=(ana@test.local) already exists", "Key (email)=([correo]) already exists"],
    ["fila 3f2b8c1e-0000-4000-8000-1234567890ab", "fila [id]"],
    ["clave sk_live_abc123 no válida", "clave [clave] no válida"],
    ["token eyJhbGciOi.eyJzdWIi.firma-x", "token [clave]"],
    ["GET https://a.example/x?token=abc falló", "GET https://a.example/x falló"],
    ["teléfono 600123456", "teléfono [número]"],
    ["Cannot read properties of undefined", "Cannot read properties of undefined"],
  ])("%s", (message, clean) => {
    expect(redact(message)).toBe(clean);
  });
});
