import { PDFDocument } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { certificatePdf } from "./pdf";

const base = { title: "Manicura básica: Nivel 1", code: "A1B2C3D4E5F6", issuedAt: "2026-12-26T10:00:00Z", scope: "level" as const };

describe("certificatePdf", () => {
  it.each([
    "Lucía Muñoz Peña",
    "Małgorzata Őry Şahin",
    "María de los Ángeles Fernández de Córdoba y Álvarez de Toledo Martínez-Bordiú",
    "X".repeat(120),
  ])("genera una página para %s", async (studentName) => {
    const pdf = await PDFDocument.load(await certificatePdf({ ...base, studentName }));
    expect(pdf.getPageCount()).toBe(1);
  });
});
