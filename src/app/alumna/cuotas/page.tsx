import type { Metadata } from "next";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { longDate } from "@/features/alumna/dates";
import { PortalForm } from "@/features/pagos/portal-form";
import { requireRole } from "@/lib/auth/session";
import { formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mis cuotas" };

export default async function SubscriptionsPage() {
  const user = await requireRole(["client", "admin"], "/alumna/cuotas");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select("id, description, amount_cents, currency, status, cancel_at, current_period_end")
    .eq("user_id", user.id)
    // Sin cliente en Stripe, el primer pago no llegó a hacerse.
    .not("stripe_customer_id", "is", null)
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (
    <>
      <PageHeader title="Mis cuotas" />
      {data.length === 0 ? (
        <EmptyState title="No tienes cuotas mensuales" action={<ButtonLink href="/cursos">Ver cursos</ButtonLink>}>
          Si pagas un curso, nivel o módulo mes a mes, lo gestionarás aquí.
        </EmptyState>
      ) : (
        <ul className="max-w-3xl divide-y divide-hueso-hondo border-y border-hueso-hondo">
          {data.map((sub) => (
            <li key={sub.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 py-7">
              <div className="max-w-md">
                <h2 className="text-titular-s">{sub.description}</h2>
                <p className="mt-1 font-semibold">{formatPrice(sub.amount_cents, sub.currency)} al mes</p>
                {sub.status === "past_due" ? (
                  <p className="mt-2 text-lacre">
                    No hemos podido cobrar la última cuota. Cambia la tarjeta para seguir viendo el contenido.
                  </p>
                ) : (
                  <p className="mt-2 text-tinta-suave">
                    {sub.status === "cancelled"
                      ? "Terminada"
                      : sub.cancel_at
                        ? `De baja: termina el ${longDate(sub.cancel_at)}`
                        : sub.current_period_end && `Próximo cobro: ${longDate(sub.current_period_end)}`}
                  </p>
                )}
              </div>
              {sub.status !== "cancelled" && <PortalForm id={sub.id} />}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
