import { expect, test } from "vitest";
import { contactSchema } from "./contact-schema";

const valid = { name: "Ana", email: "ana@correo.com", phone: "", course: "", message: "Hola" };

test("el teléfono es opcional, pero si se escribe tiene que serlo", () => {
  expect(contactSchema.safeParse(valid).success).toBe(true);
  expect(contactSchema.safeParse({ ...valid, phone: "+34 600 000 000" }).success).toBe(true);
  expect(contactSchema.safeParse({ ...valid, phone: "llámame" }).success).toBe(false);
});

test("pide nombre, correo y mensaje, con los límites de la base de datos", () => {
  expect(contactSchema.safeParse({ ...valid, name: "A" }).success).toBe(false);
  expect(contactSchema.safeParse({ ...valid, email: "ana" }).success).toBe(false);
  expect(contactSchema.safeParse({ ...valid, message: "" }).success).toBe(false);
  expect(contactSchema.safeParse({ ...valid, message: "a".repeat(2001) }).success).toBe(false);
});
