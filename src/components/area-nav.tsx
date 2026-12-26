"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string };

export function AreaNav({ name, items }: { name: string; items: NavItem[] }) {
  const path = usePathname();
  // La ruta más larga que coincide, para no marcar también la portada del área.
  const current = items
    .filter(({ href }) => path === href || path.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return (
    <nav aria-label={name} className="border-b border-hueso-hondo bg-hueso-claro">
      <ul className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-5">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item === current ? "page" : undefined}
              className="inline-flex min-h-12 items-center whitespace-nowrap border-b-2 border-transparent aria-[current]:border-oro-hondo aria-[current]:font-semibold"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
