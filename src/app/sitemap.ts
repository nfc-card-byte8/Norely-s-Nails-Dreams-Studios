import type { MetadataRoute } from "next";
import { listCourses } from "@/features/publico/courses";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await listCourses();
  const paths = ["", "/academia", "/cursos", "/tienda", "/contacto", ...courses.map((c) => `/cursos/${c.slug}`)];
  return paths.map((path) => ({ url: `${site}${path}` }));
}
