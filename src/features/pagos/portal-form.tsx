"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Notice } from "@/components/ui";
import { openPortal } from "./portal";

export function PortalForm({ id }: { id: string }) {
  const [state, action] = useActionState(openPortal, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <SubmitButton pending="Abriendo…" variant="linea">Cambiar tarjeta o darme de baja</SubmitButton>
      {state.error && <Notice tone="error">{state.error}</Notice>}
    </form>
  );
}
