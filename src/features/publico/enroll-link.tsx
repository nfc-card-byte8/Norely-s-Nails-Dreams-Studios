import { ButtonLink } from "@/components/ui";

type Props = {
  kind: "course" | "level" | "module";
  id: string;
  /** Curso al que pertenece, para la consulta. */
  slug: string;
  priceCents: number | null;
  variant?: "negro" | "oro" | "linea";
};

const LABEL = { course: "Apuntarme al curso", level: "Apuntarme al nivel", module: "Apuntarme al módulo" };

/** Sin precio, lleva a consultar. Con precio, al pago, que ya se ocupa de pedir la sesión. */
export function EnrollLink({ kind, id, slug, priceCents, variant }: Props) {
  if (priceCents === null) {
    return <ButtonLink href={`/contacto?curso=${slug}`} variant={variant}>Consultar precio</ButtonLink>;
  }
  // Sin precarga: visitar la ruta puede abrir un pago.
  return (
    <ButtonLink href={`/pagar/${kind}/${id}?volver=/alumna`} prefetch={false} variant={variant}>
      {LABEL[kind]}
    </ButtonLink>
  );
}
