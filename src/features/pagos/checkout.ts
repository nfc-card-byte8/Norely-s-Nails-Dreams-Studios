import "server-only";
import { headers } from "next/headers";
import type Stripe from "stripe";
import type { CurrentUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { failPayment, failSubscription, syncSession, type SessionState } from "./settle";
import { getStripe } from "./stripe";

export type StartResult = { clientSecret: string; publishableKey: string } | { error: string };

export const UNAVAILABLE = "El pago en línea todavía no está activo. Escríbenos y te ayudamos.";
export const FAILED = "No se ha podido abrir el pago. Prueba otra vez en unos minutos.";

/** La fila que espera el cobro: un pago único o una cuota mensual. */
export type Attempt = { table: "payments" | "subscriptions"; id: string };

async function fail({ table, id }: Attempt) {
  await (table === "payments" ? failPayment(id) : failSubscription(id));
}

export async function siteOrigin() {
  // En una acción de servidor, Next.js ya ha comprobado que el origen es esta misma web.
  return (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL;
}

/** Un intento sin terminar se cierra antes de abrir otro, para no cobrar dos veces. */
export async function closePending(attempt: Attempt & { sessionId: string | null }): Promise<SessionState> {
  const { stripe } = getStripe()!;
  const { sessionId } = attempt;
  if (!sessionId) {
    await fail(attempt);
    return "failed";
  }
  let session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.status === "open") {
    try {
      session = await stripe.checkout.sessions.expire(sessionId);
    } catch {
      // Se ha pagado o ha caducado justo ahora.
      session = await stripe.checkout.sessions.retrieve(sessionId);
    }
  }
  return syncSession(session);
}

/** Abre en Stripe el cobro de un intento ya guardado como pendiente. */
export async function openCheckout(
  user: CurrentUser,
  attempt: Attempt & { returnTo: string },
  params: Pick<Stripe.Checkout.SessionCreateParams, "line_items" | "shipping_address_collection" | "phone_number_collection">,
): Promise<StartResult> {
  const { stripe, publishableKey } = getStripe()!;
  try {
    const once = attempt.table === "payments";
    const metadata = { [once ? "payment_id" : "subscription_id"]: attempt.id, user_id: user.id };
    const session = await stripe.checkout.sessions.create(
      {
        ...params,
        mode: once ? "payment" : "subscription",
        ui_mode: "embedded_page",
        locale: "es",
        customer_email: user.email,
        client_reference_id: user.id,
        metadata,
        ...(once ? { payment_intent_data: { metadata, receipt_email: user.email } } : { subscription_data: { metadata } }),
        // Stripe exige al menos 30 minutos.
        expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        return_url: `${await siteOrigin()}/pago/resultado?sesion={CHECKOUT_SESSION_ID}&volver=${encodeURIComponent(attempt.returnTo)}`,
      },
      { idempotencyKey: `checkout-${attempt.id}` },
    );
    const { error } = await createAdminClient()
      .from(attempt.table)
      .update({ stripe_checkout_session_id: session.id })
      .eq("id", attempt.id);
    if (error) throw error;
    if (!session.client_secret) throw new Error("Stripe no ha devuelto client_secret");
    return { clientSecret: session.client_secret, publishableKey };
  } catch (error) {
    await fail(attempt);
    throw error;
  }
}
