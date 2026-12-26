"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "../form-state";
import { adminClient, failed } from "../server";

/** Marca como enviado un pedido pagado. Cancelar y devolver es cosa de Stripe. */
export async function fulfillOrder(id: string): Promise<FormState> {
  const { db } = await adminClient();
  const { data, error } = await db.from("orders").update({ status: "fulfilled" }).eq("id", id).eq("status", "paid").select("id");
  if (error) return failed(error);
  if (data.length === 0) return { error: "Este pedido ya no está pendiente de preparar. Recarga la página." };
  revalidatePath("/", "layout");
  return {};
}
