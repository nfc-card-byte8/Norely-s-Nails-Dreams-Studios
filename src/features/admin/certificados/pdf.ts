import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@cantoo/fontkit";
import { PDFDocument, rgb, type PDFFont } from "@cantoo/pdf-lib";
import { formatDate } from "../parse";

// next.config.ts incluye esta carpeta en lo que se publica.
const ASSETS = join(process.cwd(), "src/features/admin/certificados/assets");

const color = (hex: string) => {
  const n = Number.parseInt(hex, 16);
  return rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const HUESO = color("fbf8f1");
const NEGRO = color("0a0a0a");
const ORO = color("b98d35");
const ORO_HONDO = color("7a5b1d");

export type CertificateData = { studentName: string; title: string; code: string; issuedAt: string; scope: "level" | "course" };

/** Parte un texto en líneas que caben en `width`, con el mayor tamaño que lo haga en `maxLines`. */
export function fit(text: string, font: PDFFont, width: number, size: number, maxLines: number) {
  for (; ; size -= 1) {
    const lines: string[] = [];
    for (const word of text.split(/\s+/)) {
      const joined = lines.length ? `${lines.at(-1)} ${word}` : word;
      if (lines.length && font.widthOfTextAtSize(joined, size) <= width) lines[lines.length - 1] = joined;
      else lines.push(word);
    }
    const fits = lines.length <= maxLines && lines.every((l) => font.widthOfTextAtSize(l, size) <= width);
    if (fits || size <= 8) return { lines, size };
  }
}

/** Certificado de aprobado en A4 apaisado. */
export async function certificatePdf({ studentName, title, code, issuedAt, scope }: CertificateData) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const asset = (name: string) => readFile(join(ASSETS, name));
  const [italiana, regular, semibold] = await Promise.all(
    ["Italiana-Regular.ttf", "AlbertSans-Regular.ttf", "AlbertSans-SemiBold.ttf"].map(async (f) => pdf.embedFont(await asset(f), { subset: true })),
  );
  const [emblem, seal] = await Promise.all(["emblema.png", "sello.png"].map(async (f) => pdf.embedPng(await asset(f))));
  pdf.setTitle(`Certificado de ${studentName}`);
  pdf.setAuthor("Norely's Nails Dreams Studios");
  pdf.setLanguage("es");

  const W = 841.89;
  const H = 595.28;
  const page = pdf.addPage([W, H]);
  page.drawRectangle({ width: W, height: H, color: HUESO });
  page.drawRectangle({ x: 26, y: 26, width: W - 52, height: H - 52, borderColor: ORO, borderWidth: 0.75 });

  const margin = 84;
  const emblemWidth = 112;
  page.drawImage(emblem, {
    x: W - margin - emblemWidth, y: H - 72 - (emblemWidth * emblem.height) / emblem.width,
    width: emblemWidth, height: (emblemWidth * emblem.height) / emblem.width,
  });
  const sealWidth = 112;
  page.drawImage(seal, {
    x: W - margin - sealWidth + 8, y: 56,
    width: sealWidth, height: (sealWidth * seal.height) / seal.width,
  });

  // Italiana no tiene todas las letras latinas; si falta alguna, el texto va entero en Albert Sans.
  const covers = (font: PDFFont, text: string) => {
    const set = new Set(font.getCharacterSet());
    return [...text].every((c) => set.has(c.codePointAt(0)!));
  };
  const titleFont = (text: string) => (covers(italiana, text) ? italiana : regular);

  const x = margin;
  const width = W - 2 * margin;
  let y = H - 92;
  const write = (text: string, font: PDFFont, size: number, ink = NEGRO, maxLines = 1, leading = 1.14) => {
    const block = fit(text, font, width, size, maxLines);
    for (const line of block.lines) {
      page.drawText(line, { x, y, size: block.size, font, color: ink });
      y -= block.size * leading;
    }
  };

  write("Norely’s Nails Dreams Studios", semibold, 13, ORO_HONDO);
  y -= 38;
  write("Certificado de aprobado", italiana, 46);
  y -= 26;
  write("La academia certifica que", regular, 14);
  y -= 30;
  const name = studentName.normalize("NFC");
  write(name, titleFont(name), 38, ORO_HONDO, 2);
  y -= 6;
  write(scope === "course" ? "ha superado todas las prácticas del curso" : "ha superado todas las prácticas del nivel", regular, 14);
  y -= 22;
  const subject = title.normalize("NFC");
  write(subject, titleFont(subject), 26, NEGRO, 2);

  page.drawLine({ start: { x, y: 126 }, end: { x: x + width - sealWidth - 40, y: 126 }, thickness: 0.75, color: ORO });
  page.drawText("Fecha", { x, y: 104, size: 10, font: regular, color: ORO_HONDO });
  page.drawText(formatDate(issuedAt), { x, y: 86, size: 13, font: semibold, color: NEGRO });
  const right = x + 230;
  page.drawText("Código del certificado", { x: right, y: 104, size: 10, font: regular, color: ORO_HONDO });
  page.drawText(code, { x: right, y: 86, size: 13, font: semibold, color: NEGRO });

  return pdf.save();
}
