/** Lo que se puede pagar para abrir contenido. */
export const targetKinds = ["course", "level", "module"] as const;
export type TargetKind = (typeof targetKinds)[number];

export const plans = ["once", "monthly"] as const;
export type Plan = (typeof plans)[number];

export type PaymentOption = {
  kind: TargetKind;
  id: string;
  title: string;
  /** Pago único. Con los dos precios nulos: a consultar. */
  priceCents: number | null;
  /** Cuota mensual. */
  monthlyPriceCents: number | null;
  currency: string;
};

export const kindLabel: Record<TargetKind, string> = {
  course: "Curso completo",
  level: "Nivel",
  module: "Módulo",
};
