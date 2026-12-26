import { describe, expect, it } from "vitest";
import { safeNext } from "./redirect";

describe("safeNext", () => {
  it.each(["/alumna", "/cursos/manicura?paso=2#pago"])("acepta %s", (path) => {
    expect(safeNext(path)).toBe(path);
  });
  it.each([
    "https://malo.example", "//malo.example", "/\\malo.example", "/\t/malo.example",
    "/.//malo.example", "javascript:alert(1)", "", null, undefined, ["/a"],
  ])("rechaza %s", (path) => {
    expect(safeNext(path)).toBeNull();
  });
});
