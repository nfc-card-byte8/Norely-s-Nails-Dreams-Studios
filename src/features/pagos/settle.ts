import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * `ignored`: el cobro no lo creó esta web.
 * `processing`: terminado, pero el banco tarda en confirmar (p. ej. un adeudo).
 */
export type SessionState = "paid" | "processing" | "open" | "failed" | "ignored";

export async function failPayment(paymentId: string) {
  const { error } = await createAdminClient().rpc("fail_payment", { p_payment: paymentId });
  if (error) throw error;
}

/**
 * Lleva a la base de datos lo que dice Stripe. La usan el webhook y la página de
 * resultado, en cualquier orden y las veces que haga falta.
 */
export async function syncSession(session: Stripe.Checkout.Session): Promise<SessionState> {
  const paymentId = session.metadata?.payment_id;
  if (!paymentId) return "ignored";

  if (session.payment_status === "paid") {
    const intent = session.payment_intent;
    const address = session.collected_information?.shipping_details;
    const { error } = await createAdminClient().rpc("settle_payment", {
      p_payment: paymentId,
      p_intent: typeof intent === "string" ? intent : (intent?.id ?? session.id),
      p_amount: session.amount_total ?? 0,
      p_shipping: address
        ? {
            name: address.name,
            phone: session.customer_details?.phone ?? null,
            address: {
              line1: address.address.line1,
              line2: address.address.line2,
              city: address.address.city,
              state: address.address.state,
              postal_code: address.address.postal_code,
              country: address.address.country,
            },
          }
        : undefined,
    });
    if (error) throw error;
    return "paid";
  }
  if (session.status === "expired") {
    await failPayment(paymentId);
    return "failed";
  }
  return session.status === "complete" ? "processing" : "open";
}
