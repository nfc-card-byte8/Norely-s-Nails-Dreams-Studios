import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];

export const ROLES: Record<Enums["user_role"], string> = { client: "Cliente", admin: "Administración", support: "Soporte técnico" };

export const SUBSCRIPTIONS: Record<Enums["subscription_status"], string> = {
  pending: "Sin completar", active: "Al día", past_due: "Cobro fallido", cancelled: "Terminada",
};

export const PAYMENTS: Record<Enums["payment_status"], string> = {
  pending: "Sin completar", paid: "Pagado", failed: "Fallido", refunded: "Devuelto",
};
