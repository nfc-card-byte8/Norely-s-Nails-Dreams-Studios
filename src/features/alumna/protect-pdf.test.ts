import { PDFDocument } from "@cantoo/pdf-lib";
import { expect, it } from "vitest";
import { protectPdf } from "./protect-pdf";

async function sample() {
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("Guia");
  return new Uint8Array(await pdf.save());
}

it("cifra la guía y conserva sus páginas", async () => {
  const result = await protectPdf(await sample());
  await expect(PDFDocument.load(result)).rejects.toThrow(/encrypted/i);
  const opened = await PDFDocument.load(result, { password: "" });
  expect(opened.getPageCount()).toBe(1);
});

it("deja igual un PDF que ya está protegido", async () => {
  const once = await protectPdf(await sample());
  expect(await protectPdf(once)).toBe(once);
});

it("falla con un archivo que no es un PDF", async () => {
  await expect(protectPdf(new TextEncoder().encode("hola"))).rejects.toThrow();
});
