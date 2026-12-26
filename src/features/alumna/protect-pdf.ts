import { randomUUID } from "node:crypto";
import { EncryptedPDFError, PDFDocument } from "@cantoo/pdf-lib";

/**
 * Copia del PDF que se abre sin contraseña y se puede imprimir, pero que los lectores no dejan modificar.
 * La contraseña de edición es aleatoria y no se guarda. Un PDF que ya viene protegido se deja igual.
 */
export async function protectPdf(original: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(original, { updateMetadata: false });
  } catch (error) {
    if (error instanceof EncryptedPDFError) return original;
    throw error;
  }
  pdf.encrypt({
    userPassword: "",
    ownerPassword: randomUUID(),
    permissions: {
      printing: "highResolution",
      copying: true,
      contentAccessibility: true,
      modifying: false,
      annotating: false,
      fillingForms: false,
      documentAssembly: false,
    },
  });
  return new Uint8Array(await pdf.save());
}
