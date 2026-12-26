import { AreaShell } from "@/components/area-shell";
import { areaName, nav } from "@/features/alumna/nav";
import { requireRole } from "@/lib/auth/session";

// Este control solo protege el menú: cada página repite el suyo.
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireRole(["client", "admin"], "/alumna");
  return (
    <AreaShell name={areaName} nav={nav}>
      {children}
    </AreaShell>
  );
}
