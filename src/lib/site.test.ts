import { expect, it } from "vitest";
import { siteUrl } from "./site";

it("elige la dirección configurada, luego la de Vercel y luego la local", () => {
  const vercel = { VERCEL_PROJECT_PRODUCTION_URL: "academia.vercel.app" };
  expect(siteUrl({ ...vercel, NEXT_PUBLIC_SITE_URL: "https://academia.example/" })).toBe("https://academia.example");
  expect(siteUrl({ ...vercel, NEXT_PUBLIC_SITE_URL: "" })).toBe("https://academia.vercel.app");
  expect(siteUrl({})).toBe("http://localhost:3000");
});
