import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import { getStripe } from "./stripe";

/**
 * `ignored`: el cobro no lo creó esta web.
 * `processing`: terminado, pero el banco tarda en confirmar (p. ej. un adeudo).
 */
export type SessionState = "paid" | "processing" | "open" | "failed" | "ignored";

export async function failPayment(paymentId: string) {
  const { error } = await createAdminClient().rpc("fail_payment", { p_payment: paymentId });
  if (error) throw error;
}

export async function failSubscription(subscriptionId: string) {
  const { error } = await createAdminClient().rpc("fail_subscription", { p_subscription: subscriptionId });
  if (error) throw error;
}

const SUBSCRIPTION_STATUS: Record<string, Database["public"]["Enums"]["subscription_status"]> = {
  incomplete: "pending",
  active: "active",
  trialing: "active",
  canceled: "cancelled",
  incomplete_expired: "cancelled",
};

const toId = (value: string | { id: string }) => (typeof value === "string" ? value : value.id);
const toDate = (seconds: number) => new Date(seconds * 1000).toISOString();

/**
 * Anota el último mes cobrado (o el de `invoiceId`) y el estado de la cuota. Lee siempre
 * de Stripe, porque los avisos pueden llegar desordenados.
 */
export async function syncSubscription(stripeSubscriptionId: string, invoiceId?: string) {
  const { stripe } = getStripe()!;
  const subscription = await stripe.subscriptions.retrieve(stripeSubscriptionId);
  const id = subscription.metadata.subscription_id;
  if (!id) return;
  const db = createAdminClient();

  const latest = invoiceId ?? (subscription.latest_invoice && toId(subscription.latest_invoice));
  if (latest) {
    const invoice = await stripe.invoices.retrieve(latest, { expand: ["payments"] });
    if (invoice.status === "paid" && invoice.amount_paid > 0) {
      const intent = invoice.payments?.data.find((p) => p.status === "paid" && p.payment.payment_intent)?.payment.payment_intent;
      const { error } = await db.rpc("settle_invoice", {
        p_subscription: id,
        p_invoice: latest,
        p_intent: intent ? toId(intent) : latest,
        p_amount: invoice.amount_paid,
        p_period_end: toDate(Math.max(...invoice.lines.data.map((line) => line.period.end))),
      });
      if (error) throw error;
    }
  }

  const periodEnd = subscription.items.data[0].current_period_end;
  const cancelAt = subscription.cancel_at ?? (subscription.cancel_at_period_end ? periodEnd : null);
  const { error } = await db.rpc("sync_subscription", {
    p_subscription: id,
    // Lo demás (past_due, unpaid, paused) son cuotas en marcha sin cobrar.
    p_status: SUBSCRIPTION_STATUS[subscription.status] ?? "past_due",
    p_stripe_subscription: subscription.id,
    p_customer: toId(subscription.customer),
    p_period_end: toDate(periodEnd),
    // La función admite nulo; los tipos generados no lo reflejan.
    p_cancel_at: (cancelAt && toDate(cancelAt)) as string,
  });
  if (error) throw error;
}

/**
 * Lleva a la base de datos lo que dice Stripe. La usan el webhook y la página de
 * resultado, en cualquier orden y las veces que haga falta.
 */
export async function syncSession(session: Stripe.Checkout.Session): Promise<SessionState> {
  const subscriptionId = session.metadata?.subscription_id;
  if (subscriptionId) {
    if (session.status === "expired") {
      await failSubscription(subscriptionId);
      return "failed";
    }
    if (session.status !== "complete" || !session.subscription) return "open";
    await syncSubscription(toId(session.subscription));
    return session.payment_status === "paid" ? "paid" : "processing";
  }

  const paymentId = session.metadata?.payment_id;
  if (!paymentId) return "ignored";

  if (session.payment_status === "paid") {
    const intent = session.payment_intent;
    const address = session.collected_information?.shipping_details;
    const { error } = await createAdminClient().rpc("settle_payment", {
      p_payment: paymentId,
      p_intent: intent ? toId(intent) : session.id,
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
