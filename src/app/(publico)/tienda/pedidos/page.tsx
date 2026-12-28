import type { Metadata } from "next";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { formatPrice } from "@/lib/format";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mis pedidos" };

const STATUS: Record<Database["public"]["Enums"]["order_status"], string> = {
  pending: "Pendiente de pago",
  paid: "Pagado, en preparación",
  fulfilled: "Enviado",
  cancelled: "Cancelado",
  refunded: "Devuelto",
};

export default async function OrdersPage() {
  const user = await requireUser("/tienda/pedidos");
  const supabase = await createClient();
  const { data: orders, error } = await supabase
    .from("orders")
    .select("id, status, total_cents, currency, created_at, order_items(id, name, quantity)")
    .eq("user_id", user.id)
    // Un pago que no llegó a hacerse no es un pedido.
    .neq("status", "cancelled")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (
    <>
      <PageHeader title="Mis pedidos" />
      {orders.length === 0 ? (
        <EmptyState title="Todavía no has comprado nada" action={<ButtonLink href="/tienda">Ver artículos</ButtonLink>}>
          Tus compras de la tienda aparecerán aquí.
        </EmptyState>
      ) : (
        <ul className="max-w-3xl divide-y divide-hueso-hondo border-y border-hueso-hondo">
          {orders.map((order) => (
            <li key={order.id} className="flex flex-wrap justify-between gap-x-8 gap-y-2 py-6">
              <div>
                <h2 className="text-titular-s">
                  {new Date(order.created_at).toLocaleDateString("es-ES", { dateStyle: "long", timeZone: "Europe/Madrid" })}
                </h2>
                <ul className="mt-2 text-tinta-suave">
                  {order.order_items.map((item) => (
                    <li key={item.id}>{item.quantity} × {item.name}</li>
                  ))}
                </ul>
              </div>
              <div className="sm:text-right">
                <p className="font-semibold">{formatPrice(order.total_cents, order.currency)}</p>
                <p>{STATUS[order.status]}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
