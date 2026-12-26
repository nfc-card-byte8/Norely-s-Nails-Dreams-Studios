import { AreaShell } from "@/components/area-shell";
import { areaName, nav } from "@/features/soporte/nav";
import { requireRole } from "@/lib/auth/session";

// Este control solo protege el menú: cada página repite el suyo.
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireRole(["support", "admin"], "/soporte");
  return (
    <AreaShell name={areaName} nav={nav}>
      {children}
    </AreaShell>
  );
}
