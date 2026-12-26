/** Lo que se puede pagar para abrir contenido. */
export const targetKinds = ["course", "level", "module"] as const;
export type TargetKind = (typeof targetKinds)[number];

export type PaymentOption = {
  kind: TargetKind;
  id: string;
  title: string;
  /** Nulo: a consultar. */
  priceCents: number | null;
  currency: string;
};

export const kindLabel: Record<TargetKind, string> = {
  course: "Curso completo",
  level: "Nivel",
  module: "Módulo",
};
