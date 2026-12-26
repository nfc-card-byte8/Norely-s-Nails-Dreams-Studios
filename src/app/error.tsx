"use client";

import { Button, EmptyState } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-16">
      <EmptyState title="No se ha podido cargar esta página" action={<Button onClick={reset}>Volver a intentarlo</Button>}>
        Comprueba tu conexión. Si sigue fallando, prueba dentro de unos minutos.
      </EmptyState>
    </main>
  );
}
