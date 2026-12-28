"use client";

import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { useEffect, useRef, useState } from "react";
import { Notice } from "@/components/ui";
import type { StartResult } from "./checkout";

/** Ventana emergente. Existe mientras está montada; se cierra con el botón o con Escape. */
export function PaymentDialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="pago-titulo"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[min(calc(100vw-1rem),34rem)] overflow-y-auto overscroll-contain rounded-lg bg-hueso-claro text-negro backdrop:bg-negro/50"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-hueso-hondo bg-hueso-claro px-6 py-3">
        <h2 id="pago-titulo" className="text-titular-s">{title}</h2>
        <button type="button" onClick={onClose} className="min-h-11 underline-offset-8 decoration-oro hover:underline">
          Cerrar
        </button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}

function Loading() {
  return <p role="status" className="py-10 text-center text-tinta-suave">Abriendo el pago seguro…</p>;
}

/** El formulario de Stripe, o el motivo por el que no se abre. Sin `result`, está cargando. */
export function CheckoutFrame({ result }: { result: StartResult | null }) {
  if (!result) return <Loading />;
  if ("error" in result) return <Notice tone="error">{result.error}</Notice>;
  return <StripeForm {...result} />;
}

function StripeForm({ clientSecret, publishableKey }: { clientSecret: string; publishableKey: string }) {
  const [stripe, setStripe] = useState<Stripe | null>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    loadStripe(publishableKey).then(setStripe, () => setBlocked(true));
  }, [publishableKey]);

  if (blocked) {
    return (
      <Notice tone="error">
        No se ha podido cargar el formulario de pago. Revisa tu conexión o desactiva el bloqueador de anuncios y prueba
        otra vez.
      </Notice>
    );
  }
  if (!stripe) return <Loading />;
  return (
    <EmbeddedCheckoutProvider stripe={stripe} options={{ clientSecret }}>
      <EmbeddedCheckout />
    </EmbeddedCheckoutProvider>
  );
}
