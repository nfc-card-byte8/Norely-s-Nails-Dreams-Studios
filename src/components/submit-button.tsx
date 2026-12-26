"use client";

import { useFormStatus } from "react-dom";
import { Button } from "./ui";

/** Botón de envío que se bloquea mientras la acción está en marcha. */
export function SubmitButton({ children, pending, ...props }: React.ComponentProps<typeof Button> & { pending: string }) {
  const status = useFormStatus();
  return (
    <Button type="submit" disabled={status.pending} {...props}>
      {status.pending ? pending : children}
    </Button>
  );
}
