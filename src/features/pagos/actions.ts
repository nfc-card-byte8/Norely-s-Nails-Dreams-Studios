"use server";

import { z } from "zod";
import { safeNext } from "@/lib/auth/redirect";
import { requireUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { closePending, FAILED, openCheckout, UNAVAILABLE, type StartResult } from "./checkout";
import { getStripe } from "./stripe";
import { getTarget, hasAccess, hasLiveSubscription } from "./target-data";
import { plans, targetKinds } from "./targets";

const input = z.object({ kind: z.enum(targetKinds), id: z.uuid(), plan: z.enum(plans), returnTo: z.string() });

export async function startCoursePayment(raw: z.input<typeof input>): Promise<StartResult> {
  const { kind, id, plan, returnTo } = input.parse(raw);
  const user = await requireUser(`/pagar/${kind}/${id}`);
  if (!getStripe()) return { error: UNAVAILABLE };

  try {
    const target = await getTarget(kind, id);
    if (!target) return { error: "Este contenido ya no está disponible." };
    const amount = plan === "once" ? target.priceCents : target.monthlyPriceCents;
    if (amount === null) return { error: "Este precio es a consultar. Escríbenos y te informamos." };

    // Cierra los intentos a medias de las dos formas de pago.
    const db = createAdminClient();
    for (const table of ["payments", "subscriptions"] as const) {
      const pending = await db
        .from(table)
        .select("id, stripe_checkout_session_id")
        .eq("user_id", user.id)
        .eq("status", "pending")
        .eq(`${kind}_id`, id);
      if (pending.error) throw pending.error;
      for (const row of pending.data) {
        if ((await closePending({ table, id: row.id, sessionId: row.stripe_checkout_session_id })) === "processing") {
          return { error: "Tu banco está confirmando un pago anterior. El contenido se abrirá solo cuando termine." };
        }
      }
    }
    if (await hasAccess(user.id, target)) {
      return { error: "Ya lo tienes pagado. Recarga la página para ver el contenido." };
    }
    if (await hasLiveSubscription(user.id, target)) {
      return { error: "Tienes una cuota en marcha sin cobrar. Cambia la tarjeta en «Mis cuotas», dentro de tu área." };
    }

    const table = plan === "once" ? "payments" : "subscriptions";
    const created = await db
      .from(table)
      .insert({
        user_id: user.id,
        customer_email: user.email,
        description: target.title,
        course_id: kind === "course" ? id : null,
        level_id: kind === "level" ? id : null,
        module_id: kind === "module" ? id : null,
        amount_cents: amount,
        currency: target.currency,
      })
      .select("id")
      .single();
    if (created.error) throw created.error;

    return await openCheckout(
      user,
      { table, id: created.data.id, returnTo: safeNext(returnTo) ?? "/alumna" },
      {
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: target.currency,
              unit_amount: amount,
              product_data: { name: target.title },
              ...(plan === "monthly" && { recurring: { interval: "month" as const } }),
            },
          },
        ],
      },
    );
  } catch (error) {
    console.error("No se ha podido abrir el pago", error);
    return { error: FAILED };
  }
}
