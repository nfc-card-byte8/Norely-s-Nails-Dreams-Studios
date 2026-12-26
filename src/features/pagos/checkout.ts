import "server-only";
import { headers } from "next/headers";
import type Stripe from "stripe";
import type { CurrentUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { failPayment, syncSession, type SessionState } from "./settle";
import { getStripe } from "./stripe";

export type StartResult = { clientSecret: string; publishableKey: string } | { error: string };

export const UNAVAILABLE = "El pago en línea todavía no está activo. Escríbenos y te ayudamos.";
export const FAILED = "No se ha podido abrir el pago. Prueba otra vez en unos minutos.";

/** Un intento sin terminar se cierra antes de abrir otro, para no cobrar dos veces. */
export async function closePending(payment: { id: string; stripe_checkout_session_id: string | null }): Promise<SessionState> {
  const { stripe } = getStripe()!;
  const sessionId = payment.stripe_checkout_session_id;
  if (!sessionId) {
    await failPayment(payment.id);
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

/** Abre el cobro en Stripe de un pago ya guardado como pendiente. */
export async function openCheckout(
  user: CurrentUser,
  payment: { id: string; returnTo: string },
  params: Pick<Stripe.Checkout.SessionCreateParams, "line_items" | "shipping_address_collection" | "phone_number_collection">,
): Promise<StartResult> {
  const { stripe, publishableKey } = getStripe()!;
  try {
    // Next.js ya ha comprobado que el origen es esta misma web.
    const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL;
    const metadata = { payment_id: payment.id, user_id: user.id };
    const session = await stripe.checkout.sessions.create(
      {
        ...params,
        mode: "payment",
        ui_mode: "embedded_page",
        locale: "es",
        customer_email: user.email,
        client_reference_id: user.id,
        metadata,
        payment_intent_data: { metadata, receipt_email: user.email },
        // Stripe exige al menos 30 minutos.
        expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        return_url: `${origin}/pago/resultado?sesion={CHECKOUT_SESSION_ID}&volver=${encodeURIComponent(payment.returnTo)}`,
      },
      { idempotencyKey: `checkout-${payment.id}` },
    );
    const { error } = await createAdminClient()
      .from("payments")
      .update({ stripe_checkout_session_id: session.id })
      .eq("id", payment.id);
    if (error) throw error;
    if (!session.client_secret) throw new Error("Stripe no ha devuelto client_secret");
    return { clientSecret: session.client_secret, publishableKey };
  } catch (error) {
    await failPayment(payment.id);
    throw error;
  }
}
