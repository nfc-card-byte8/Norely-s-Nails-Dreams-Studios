import type { NavItem } from "@/components/area-nav";

export const areaName = "Área de alumnas";

/** Añade aquí cada página nueva del área. */
export const nav: NavItem[] = [
  { href: "/alumna", label: "Mis cursos" },
  { href: "/alumna/practicas", label: "Prácticas" },
  { href: "/alumna/cuotas", label: "Mis cuotas" },
  { href: "/alumna/certificados", label: "Certificados" },
];
