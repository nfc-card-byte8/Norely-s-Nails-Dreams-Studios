"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { closePending, FAILED, openCheckout, UNAVAILABLE, type StartResult } from "@/features/pagos/checkout";
import { getStripe } from "@/features/pagos/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_UNITS } from "./cart";

const input = z
  .array(z.object({ product_id: z.uuid(), quantity: z.int().min(1).max(MAX_UNITS) }))
  .min(1)
  .max(50);

/** Países a los que se envía. */
const SHIPPING_COUNTRIES = ["ES"] as const;

export async function startOrderPayment(raw: z.input<typeof input>): Promise<StartResult> {
  const items = input.parse(raw);
  const user = await requireUser("/tienda/cesta");
  if (!getStripe()) return { error: UNAVAILABLE };

  try {
    const db = createAdminClient();
    // Cierra la compra que dejó a medias, y así recupera sus unidades.
    const pending = await db
      .from("payments")
      .select("id, stripe_checkout_session_id")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .not("order_id", "is", null);
    if (pending.error) throw pending.error;
    for (const payment of pending.data) {
      if ((await closePending({ table: "payments", id: payment.id, sessionId: payment.stripe_checkout_session_id })) === "paid") {
        return { error: "Tu compra anterior ya está pagada. Mírala en «Mis pedidos» antes de comprar otra vez." };
      }
    }

    const created = await db.rpc("create_order", { p_user: user.id, p_items: items }).single();
    if (created.error) {
      const { message, details } = created.error;
      if (message === "out_of_stock") return { error: `No quedan suficientes unidades de ${details}. Cambia la cantidad.` };
      if (message === "product_unavailable") {
        return { error: `${details || "Un artículo"} ya no está a la venta. Quítalo de la cesta.` };
      }
      throw created.error;
    }

    const { order_id, payment_id } = created.data;
    const lines = await db.from("order_items").select("name, unit_price_cents, quantity, orders(currency)").eq("order_id", order_id);
    if (lines.error) throw lines.error;

    return await openCheckout(
      user,
      { table: "payments", id: payment_id, returnTo: "/tienda/pedidos" },
      {
        line_items: lines.data.map((line) => ({
          quantity: line.quantity,
          price_data: {
            currency: line.orders.currency,
            unit_amount: line.unit_price_cents,
            product_data: { name: line.name },
          },
        })),
        shipping_address_collection: { allowed_countries: [...SHIPPING_COUNTRIES] },
        phone_number_collection: { enabled: true },
      },
    );
  } catch (error) {
    console.error("No se ha podido abrir la compra", error);
    return { error: FAILED };
  }
}
