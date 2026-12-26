import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { UnlockForm } from "@/features/soporte/unlock-form";
import { isSupportUnlocked, requireRole } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Soporte técnico" };

export default async function SupportPage() {
  await requireRole(["support", "admin"], "/soporte");
  if (!(await isSupportUnlocked())) {
    return (
      <>
        <PageHeader title="Soporte técnico">
          <p>Escribe la clave para abrir esta sección. Se cierra sola a las 8 horas.</p>
        </PageHeader>
        <UnlockForm />
      </>
    );
  }
  return (
    <PageHeader title="Soporte técnico">
      <p>La sección está abierta en esta sesión.</p>
    </PageHeader>
  );
}
