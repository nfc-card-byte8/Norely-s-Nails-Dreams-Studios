"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui";
import { unlockSupport } from "./actions";

export function UnlockForm() {
  const [state, action] = useActionState(unlockSupport, {});
  return (
    <form action={action} className="max-w-sm space-y-5">
      <Field label="Clave de soporte" name="clave" type="password" inputMode="numeric" autoComplete="off" required error={state.error} />
      <SubmitButton pending="Comprobando…">Abrir soporte</SubmitButton>
    </form>
  );
}
