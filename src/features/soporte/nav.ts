import type { NavItem } from "@/components/area-nav";

export const areaName = "Soporte técnico";

/** Añade aquí cada página nueva del área. */
export const nav: NavItem[] = [
  { href: "/soporte", label: "Estado" },
  { href: "/soporte/incidencias", label: "Incidencias" },
  { href: "/soporte/errores", label: "Errores" },
];
