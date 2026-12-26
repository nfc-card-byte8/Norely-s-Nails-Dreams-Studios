import { ButtonLink } from "@/components/ui";
import { CoursePayment } from "@/features/pagos/course-payment";
import type { PaymentOption } from "@/features/pagos/targets";

type Props = {
  /** Qué se puede pagar para abrir este contenido, de menos a más. */
  options: PaymentOption[];
  /** Ruta a la que volver después de pagar. */
  returnTo: string;
};

/**
 * Aparece cuando el contenido está cerrado y abre la ventana de pago. Aquí no se decide
 * el acceso: el contenido se abre cuando existe la fila vigente en `access_grants`.
 */
export function PaymentSlot({ options, returnTo }: Props) {
  return (
    <section aria-labelledby="pago" className="max-w-2xl">
      <h2 id="pago" className="text-titular-s">Este contenido se abre con el pago al día</h2>
      <p className="mt-3 text-tinta-suave">Si ya has pagado y no ves tus clases, avisa a la academia.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {options.length > 0 && <CoursePayment options={options} returnTo={returnTo} />}
        <ButtonLink href="/alumna" variant="linea">Volver a mis cursos</ButtonLink>
      </div>
    </section>
  );
}
