"use client";

import { Button, ButtonLink, EmptyState } from "@/components/ui";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-16">
      <EmptyState
        title="No se ha podido cargar esta página"
        action={
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => retry()}>Volver a intentarlo</Button>
            <ButtonLink variant="linea" href={error.digest ? `/ayuda?codigo=${encodeURIComponent(error.digest)}` : "/ayuda"}>
              Avisar a soporte
            </ButtonLink>
          </div>
        }
      >
        Comprueba tu conexión. Si sigue fallando, prueba dentro de unos minutos.
      </EmptyState>
    </main>
  );
}
