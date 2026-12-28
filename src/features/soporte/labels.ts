import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];
export type TicketStatus = Enums["ticket_status"];
export type TicketPriority = Enums["ticket_priority"];
export type TicketCategory = Enums["ticket_category"];

export const statusLabels: Record<TicketStatus, string> = {
  open: "Abierta",
  in_progress: "En curso",
  resolved: "Resuelta",
};

export const priorityLabels: Record<TicketPriority, string> = { low: "Baja", normal: "Normal", high: "Alta" };

export const categoryLabels: Record<TicketCategory, string> = {
  account: "Mi cuenta o la contraseña",
  classes: "Clases, vídeos o guías",
  practices: "Prácticas o certificados",
  payments: "Pagos",
  shop: "Tienda y pedidos",
  other: "Otra cosa",
};

export function hasKey<T extends string>(labels: Record<T, string>, value: unknown): value is T {
  return typeof value === "string" && Object.hasOwn(labels, value);
}

export function formatMoment(iso: string) {
  return new Date(iso).toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" });
}
