import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { PaymentOption, TargetKind } from "./targets";

/** El curso y el nivel que lo contienen, porque pagarlos también lo abre. */
export type Target = PaymentOption & { courseId: string; levelId?: string };

/** Nulo si no existe o no está publicado (lo decide la base de datos). */
export async function getTarget(kind: TargetKind, id: string): Promise<Target | null> {
  const supabase = await createClient();
  if (kind === "course") {
    const { data, error } = await supabase
      .from("courses")
      .select("title, price_cents, monthly_price_cents, currency")
      .eq("id", id)
      .eq("published", true)
      .maybeSingle();
    if (error) throw error;
    return (
      data && {
        kind,
        id,
        title: data.title,
        priceCents: data.price_cents,
        monthlyPriceCents: data.monthly_price_cents,
        currency: data.currency,
        courseId: id,
      }
    );
  }
  if (kind === "level") {
    const { data, error } = await supabase
      .from("levels")
      .select("title, price_cents, monthly_price_cents, currency, courses!inner(id, title)")
      .eq("id", id)
      .eq("published", true)
      .eq("courses.published", true)
      .maybeSingle();
    if (error) throw error;
    return (
      data && {
        kind,
        id,
        title: `${data.courses.title}: ${data.title}`,
        priceCents: data.price_cents,
        monthlyPriceCents: data.monthly_price_cents,
        currency: data.currency,
        courseId: data.courses.id,
        levelId: id,
      }
    );
  }
  const { data, error } = await supabase
    .from("modules")
    .select("title, price_cents, monthly_price_cents, currency, levels!inner(id, title, courses!inner(id, title))")
    .eq("id", id)
    .eq("published", true)
    .eq("levels.published", true)
    .eq("levels.courses.published", true)
    .maybeSingle();
  if (error) throw error;
  return (
    data && {
      kind,
      id,
      title: `${data.levels.courses.title}, ${data.levels.title}: ${data.title}`,
      priceCents: data.price_cents,
      monthlyPriceCents: data.monthly_price_cents,
      currency: data.currency,
      courseId: data.levels.courses.id,
      levelId: data.levels.id,
    }
  );
}

function covering(target: Target) {
  const covers = [`course_id.eq.${target.courseId}`];
  if (target.levelId) covers.push(`level_id.eq.${target.levelId}`);
  if (target.kind === "module") covers.push(`module_id.eq.${target.id}`);
  return covers.join(",");
}

/** ¿Tiene pagado esto, o el nivel o curso que lo contiene? */
export async function hasAccess(userId: string, target: Target): Promise<boolean> {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("access_grants")
    .select("id")
    .eq("user_id", userId)
    .is("revoked_at", null)
    .lte("starts_at", now)
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .or(covering(target))
    .limit(1);
  if (error) throw error;
  return data.length > 0;
}

/** ¿Hay una cuota en marcha que lo cubre, aunque el último cobro haya fallado? */
export async function hasLiveSubscription(userId: string, target: Target): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", userId)
    .in("status", ["active", "past_due"])
    .or(covering(target))
    .limit(1);
  if (error) throw error;
  return data.length > 0;
}
