import type { Practice } from "./data";

export type PracticeState = "locked" | "ready" | "submitted" | "approved" | "rejected";

export const STATE_LABEL: Record<PracticeState, string> = {
  locked: "Se abre al completar el nivel",
  ready: "Lista para entregar",
  submitted: "Pendiente de valorar",
  approved: "Aprobada",
  rejected: "Por repetir",
};

/** La entrega más reciente manda; sin entregas, depende de si el nivel está completado. */
export function practiceState(submissions: Pick<Practice["practice_submissions"][number], "status">[], levelCompleted: boolean): PracticeState {
  return submissions[0]?.status ?? (levelCompleted ? "ready" : "locked");
}
