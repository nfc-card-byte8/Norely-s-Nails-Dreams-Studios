import type { ReactNode } from "react";
import { AreaNav, type NavItem } from "./area-nav";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Marco común: cabecera, menú del área si tiene más de una página, y pie. */
export function AreaShell({ name, nav = [], children }: { name?: string; nav?: NavItem[]; children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {name && nav.length > 1 && <AreaNav name={name} items={nav} />}
      <main id="contenido" className="mx-auto w-full max-w-6xl px-5 py-12 sm:py-16">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
