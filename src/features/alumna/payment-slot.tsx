import { ButtonLink } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import type { PaymentOption } from "./syllabus";

const KIND = { course: "Curso completo", level: "Nivel", module: "Módulo" };

type Props = {
  /** Qué se puede pagar para abrir este contenido, de menos a más. */
  options: PaymentOption[];
  /** Ruta a la que volver después de pagar. */
  returnTo: string;
};

/**
 * Punto de enganche de Pagos: aparece cuando el contenido está cerrado. La ventana de Stripe
 * sustituye el cuerpo de este componente y recibe las mismas propiedades. Aquí no se decide
 * el acceso: el contenido se abre cuando existe la fila vigente en `access_grants`.
 */
export function PaymentSlot({ options, returnTo }: Props) {
  return (
    <section aria-labelledby="pago" data-return-to={returnTo} className="sobre-negro max-w-2xl rounded-md bg-negro p-6 text-hueso-claro sm:p-8">
      <h2 id="pago" className="text-titular-s text-oro-claro">Este contenido se abre con el pago al día</h2>
      <ul className="mt-5 divide-y divide-hueso-claro/20 border-y border-hueso-claro/20">
        {options.map((option) => (
          <li key={option.id} className="flex items-baseline justify-between gap-6 py-3">
            <span>
              <span className="block text-sm text-hueso-hondo">{KIND[option.kind]}</span>
              {option.title}
            </span>
            <span className="whitespace-nowrap font-semibold">{formatPrice(option.priceCents, option.currency)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5">El pago en línea todavía no está activo. Si ya has pagado y no ves tus clases, avisa a la academia.</p>
      <ButtonLink href="/alumna" variant="linea" className="mt-5">Volver a mis cursos</ButtonLink>
    </section>
  );
}
