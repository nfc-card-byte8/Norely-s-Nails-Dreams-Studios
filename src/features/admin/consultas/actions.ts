"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "../form-state";
import { adminClient, failed } from "../server";

export async function setHandled(id: string, handled: boolean) {
  const { db } = await adminClient();
  const { error } = await db.from("contact_requests").update({ handled_at: handled ? new Date().toISOString() : null }).eq("id", id);
  if (error) throw error;
  revalidatePath("/admin", "layout");
}

export async function deleteRequest(id: string): Promise<FormState> {
  const { db } = await adminClient();
  const { error } = await db.from("contact_requests").delete().eq("id", id);
  if (error) return failed(error);
  revalidatePath("/admin", "layout");
  return {};
}
