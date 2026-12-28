"use server";

import { redirect } from "next/navigation";
import type Stripe from "stripe";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { FAILED, siteOrigin, UNAVAILABLE } from "./checkout";
import { getStripe } from "./stripe";

export type PortalState = { error?: string };

const APP = "norelys-nails-dreams-studios";

/** La página de Stripe para cambiar la tarjeta, ver recibos y darse de baja al acabar el mes. */
async function portalConfiguration(stripe: Stripe) {
  const { data } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const existing = data.find((c) => c.metadata?.app === APP);
  if (existing) return existing.id;
  const created = await stripe.billingPortal.configurations.create({
    metadata: { app: APP },
    features: {
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
    },
  });
  return created.id;
}

export async function openPortal(_: PortalState, form: FormData): Promise<PortalState> {
  const user = await requireUser("/alumna/cuotas");
  const id = z.uuid().safeParse(form.get("id"));
  const config = getStripe();
  if (!config) return { error: UNAVAILABLE };
  if (!id.success) return { error: FAILED };

  let url: string;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("id", id.data)
      .eq("user_id", user.id)
      .single();
    if (error) throw error;
    if (!data.stripe_customer_id) return { error: FAILED };
    const session = await config.stripe.billingPortal.sessions.create({
      customer: data.stripe_customer_id,
      configuration: await portalConfiguration(config.stripe),
      locale: "es",
      return_url: `${await siteOrigin()}/alumna/cuotas`,
    });
    url = session.url;
  } catch (error) {
    console.error("No se ha podido abrir la gestión de la cuota", error);
    return { error: "No se ha podido abrir. Prueba otra vez en unos minutos." };
  }
  redirect(url);
}
