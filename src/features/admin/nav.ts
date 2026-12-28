import type { NavItem } from "@/components/area-nav";

export const areaName = "Administración";

/** Añade aquí cada página nueva del área. */
export const nav: NavItem[] = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/cursos", label: "Cursos" },
  { href: "/admin/clientes", label: "Clientes" },
  { href: "/admin/entregas", label: "Prácticas entregadas" },
  { href: "/admin/certificados", label: "Certificados" },
  { href: "/admin/articulos", label: "Artículos" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/consultas", label: "Consultas" },
];
