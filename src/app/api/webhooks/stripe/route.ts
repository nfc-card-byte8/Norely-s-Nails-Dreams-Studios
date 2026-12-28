import type Stripe from "stripe";
import { failPayment, syncSession, syncSubscription } from "@/features/pagos/settle";
import { getStripe } from "@/features/pagos/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

/** Stripe avisa aquí de cada cobro. Si respondemos con error, lo reintenta. */
export async function POST(request: Request) {
  const config = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!config || !secret) return new Response("Stripe no está configurado", { status: 503 });

  let event: Stripe.Event;
  try {
    event = config.stripe.webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return new Response("Firma no válida", { status: 400 });
  }

  const db = createAdminClient();
  const seen = await db.from("stripe_events").select("id").eq("id", event.id).maybeSingle();
  if (seen.error) throw seen.error;
  if (seen.data) return Response.json({ received: true });

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.expired":
      await syncSession(event.data.object);
      break;
    case "checkout.session.async_payment_failed": {
      const paymentId = event.data.object.metadata?.payment_id;
      if (paymentId) await failPayment(paymentId);
      break;
    }
    case "invoice.paid": {
      const subscription = event.data.object.parent?.subscription_details?.subscription;
      if (subscription) {
        await syncSubscription(typeof subscription === "string" ? subscription : subscription.id, event.data.object.id);
      }
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object.id);
      break;
    case "charge.refunded": {
      // `refunded` solo es cierto cuando se ha devuelto todo.
      const { refunded, payment_intent: intent } = event.data.object;
      if (refunded && intent) {
        const { error } = await db.rpc("refund_payment", { p_intent: typeof intent === "string" ? intent : intent.id });
        if (error) throw error;
      }
      break;
    }
  }

  // Al final: si algo falla antes, el reintento de Stripe vuelve a aplicarlo.
  const { error } = await db.from("stripe_events").upsert({ id: event.id, type: event.type }, { ignoreDuplicates: true });
  if (error) throw error;
  return Response.json({ received: true });
}
