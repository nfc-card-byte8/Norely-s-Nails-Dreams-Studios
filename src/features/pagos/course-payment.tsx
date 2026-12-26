"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import { startCoursePayment } from "./actions";
import type { StartResult } from "./checkout";
import { CheckoutFrame, PaymentDialog } from "./payment-dialog";
import { kindLabel, type PaymentOption, type Plan } from "./targets";

/** Ventana de pago del contenido bloqueado. Se abre sola al cargar la página. */
export function CoursePayment({ options, returnTo }: { options: PaymentOption[]; returnTo: string }) {
  const [open, setOpen] = useState(true);
  const [chosen, setChosen] = useState<PaymentOption | null>(null);
  const [result, setResult] = useState<StartResult | null>(null);
  const [pending, startTransition] = useTransition();

  function choose(option: PaymentOption, plan: Plan) {
    setChosen(option);
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await startCoursePayment({ kind: option.kind, id: option.id, plan, returnTo }));
      } catch {
        setResult({ error: "Se ha perdido la conexión. Prueba otra vez." });
      }
    });
  }

  function close() {
    setOpen(false);
    setChosen(null);
    setResult(null);
  }

  return (
    <>
      <Button type="button" disabled={pending} onClick={() => setOpen(true)}>Ver opciones de pago</Button>
      {open && (
        <PaymentDialog title={chosen?.title ?? "Abre este contenido"} onClose={close}>
          {chosen ? (
            <CheckoutFrame result={result} />
          ) : (
            <>
              <p>Con el pago al día se abren las clases, los vídeos y las guías.</p>
              <ul className="mt-5 divide-y divide-hueso-hondo border-y border-hueso-hondo">
                {options.map((option) => (
                  <li key={`${option.kind}-${option.id}`} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div>
                      <p className="text-sm text-tinta-suave">{kindLabel[option.kind]}</p>
                      <p className="font-semibold">{option.title}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {option.priceCents !== null && (
                        <Button type="button" onClick={() => choose(option, "once")}>
                          Pagar {formatPrice(option.priceCents, option.currency)}
                        </Button>
                      )}
                      {option.monthlyPriceCents !== null && (
                        <Button type="button" variant="linea" onClick={() => choose(option, "monthly")}>
                          {formatPrice(option.monthlyPriceCents, option.currency)} al mes
                        </Button>
                      )}
                      {option.priceCents === null && option.monthlyPriceCents === null && (
                        <Link href="/contacto" className="inline-flex min-h-11 items-center font-semibold text-oro-hondo underline underline-offset-4">
                          Precio a consultar
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {options.some((option) => option.kind === "module") && (
                <p className="mt-4 text-sm text-tinta-suave">
                  Un módulo suelto abre solo sus clases. Para entregar las prácticas y optar al certificado hace falta el
                  nivel completo.
                </p>
              )}
              {options.some((option) => option.monthlyPriceCents !== null) && (
                <p className="mt-4 text-sm text-tinta-suave">
                  La cuota se cobra cada mes hasta que te des de baja. Puedes hacerlo cuando quieras en «Mis cuotas».
                </p>
              )}
            </>
          )}
        </PaymentDialog>
      )}
    </>
  );
}
