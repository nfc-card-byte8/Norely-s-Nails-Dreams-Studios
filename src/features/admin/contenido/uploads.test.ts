import { describe, expect, it } from "vitest";
import { checkFile, ownsPath } from "./uploads";

const id = "40000000-0000-0000-0000-000000000001";
const file = "50000000-0000-0000-0000-000000000001.pdf";

describe("checkFile", () => {
  it("admite un PDF como guía, con cualquier capitalización", () => {
    expect(checkFile("guide", "Guía 1.PDF", 1000)).toEqual({ ext: "pdf", type: "application/pdf" });
  });
  it("rechaza otros tipos, vacíos y demasiado grandes", () => {
    expect(checkFile("guide", "guia.docx", 1000).error).toContain("PDF");
    expect(checkFile("guide", "guia", 1000).error).toBeDefined();
    expect(checkFile("video", "clase.mp4", 0).error).toBeDefined();
    expect(checkFile("video", "clase.mp4", 51 * 1024 * 1024).error).toContain("YouTube");
  });
});

describe("ownsPath", () => {
  it("solo admite rutas de ese elemento", () => {
    expect(ownsPath("guide", id, `${id}/${file}`)).toBe(true);
    expect(ownsPath("cover", id, `courses/${id}/${file}`)).toBe(true);
    expect(ownsPath("guide", id, `${id}/../${file}`)).toBe(false);
    expect(ownsPath("guide", id, `otra/${file}`)).toBe(false);
  });
});
