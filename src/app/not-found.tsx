import { AreaShell } from "@/components/area-shell";
import { ButtonLink, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <AreaShell>
      <EmptyState title="Esta página no existe" action={<ButtonLink href="/">Ir al inicio</ButtonLink>}>
        Puede que la dirección esté mal escrita o que tu cuenta no tenga acceso.
      </EmptyState>
    </AreaShell>
  );
}
