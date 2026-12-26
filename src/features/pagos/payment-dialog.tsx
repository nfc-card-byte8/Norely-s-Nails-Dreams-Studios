"use client";

import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useEffect, useMemo, useRef } from "react";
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
      className="m-auto max-h-[calc(100dvh-1rem)] w-[min(calc(100vw-1rem),34rem)] overflow-y-auto overscroll-contain rounded-lg border border-oro bg-hueso-claro text-negro backdrop:bg-negro/75"
    >
      <div className="sobre-negro sticky top-0 z-10 flex items-center justify-between gap-4 bg-negro px-5 py-3 text-hueso">
        <h2 id="pago-titulo" className="text-titular-s text-oro-claro">{title}</h2>
        <button type="button" onClick={onClose} className="min-h-11 px-2 underline-offset-8 hover:text-oro-claro hover:underline">
          Cerrar
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

/** El formulario de Stripe, o el motivo por el que no se abre. Sin `result`, está cargando. */
export function CheckoutFrame({ result }: { result: StartResult | null }) {
  if (!result) return <p role="status" className="py-10 text-center text-tinta-suave">Abriendo el pago seguro…</p>;
  if ("error" in result) return <Notice tone="error">{result.error}</Notice>;
  return <StripeForm {...result} />;
}

function StripeForm({ clientSecret, publishableKey }: { clientSecret: string; publishableKey: string }) {
  const stripe = useMemo(() => loadStripe(publishableKey), [publishableKey]);
  return (
    <EmbeddedCheckoutProvider stripe={stripe} options={{ clientSecret }}>
      <EmbeddedCheckout />
    </EmbeddedCheckoutProvider>
  );
}
