"use server";

import { z } from "zod";
import { safeNext } from "@/lib/auth/redirect";
import { requireUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { closePending, FAILED, openCheckout, UNAVAILABLE, type StartResult } from "./checkout";
import { getStripe } from "./stripe";
import { getTarget, hasAccess } from "./target-data";
import { targetKinds } from "./targets";

const input = z.object({ kind: z.enum(targetKinds), id: z.uuid(), returnTo: z.string() });

export async function startCoursePayment(raw: z.input<typeof input>): Promise<StartResult> {
  const { kind, id, returnTo } = input.parse(raw);
  const user = await requireUser(`/pagar/${kind}/${id}`);
  if (!getStripe()) return { error: UNAVAILABLE };

  try {
    const target = await getTarget(kind, id);
    if (!target) return { error: "Este contenido ya no está disponible." };
    if (target.priceCents === null) return { error: "Este precio es a consultar. Escríbenos y te informamos." };

    const db = createAdminClient();
    const pending = await db
      .from("payments")
      .select("id, stripe_checkout_session_id")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .eq(`${kind}_id`, id);
    if (pending.error) throw pending.error;
    for (const payment of pending.data) {
      if ((await closePending(payment)) === "processing") {
        return { error: "Tu banco está confirmando un pago anterior. El contenido se abrirá solo cuando termine." };
      }
    }
    if (await hasAccess(user.id, target)) {
      return { error: "Ya lo tienes pagado. Recarga la página para ver el contenido." };
    }

    const created = await db
      .from("payments")
      .insert({
        user_id: user.id,
        customer_email: user.email,
        description: target.title,
        course_id: kind === "course" ? id : null,
        level_id: kind === "level" ? id : null,
        module_id: kind === "module" ? id : null,
        amount_cents: target.priceCents,
        currency: target.currency,
      })
      .select("id")
      .single();
    if (created.error) throw created.error;

    return await openCheckout(
      user,
      { id: created.data.id, returnTo: safeNext(returnTo) ?? "/alumna" },
      {
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: target.currency,
              unit_amount: target.priceCents,
              product_data: { name: target.title },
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
