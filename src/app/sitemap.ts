import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { listCourses } from "@/features/publico/courses";


export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await listCourses();
  const paths = ["", "/academia", "/cursos", "/tienda", "/contacto", ...courses.map((c) => `/cursos/${c.slug}`)];
  return paths.map((path) => ({ url: `${siteUrl()}${path}` }));
}
