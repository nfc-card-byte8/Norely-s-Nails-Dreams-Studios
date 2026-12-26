import { expect, it } from "vitest";
import { fileProblem, MAX_MB } from "./upload-rules";

const file = (type: string, size = 10) => ({ name: "archivo", type, size });

it("acepta fotos, vídeos y PDF dentro del límite", () => {
  expect(fileProblem(file("image/jpeg"))).toBeNull();
  expect(fileProblem(file("video/quicktime", MAX_MB * 1024 * 1024))).toBeNull();
});

it("explica por qué no vale un archivo", () => {
  expect(fileProblem(file("image/heic"))).toContain("no es una foto");
  expect(fileProblem(file("video/mp4", MAX_MB * 1024 * 1024 + 1))).toContain("pasa de 50 MB");
  expect(fileProblem(file("image/png", 0))).toContain("vacío");
});
