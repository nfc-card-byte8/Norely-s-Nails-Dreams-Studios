import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { ConfirmButton } from "@/features/admin/form";
import { formatDate } from "@/features/admin/parse";
import { fulfillOrder } from "@/features/admin/pedidos/actions";
import { shippingLines } from "@/features/admin/pedidos/shipping";
import { adminClient, pageRange, param } from "@/features/admin/server";
import { Badge, LINK, Pager, ROWS, SearchForm } from "@/features/admin/ui";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Pedidos" };

const STATUS = { pending: "Sin pagar", paid: "Por preparar", fulfilled: "Enviado", cancelled: "Cancelado", refunded: "Devuelto" } as const;
type Status = keyof typeof STATUS;

export default async function OrdersPage({ searchParams }: PageProps<"/admin/pedidos">) {
  const { db } = await adminClient();
  const params = await searchParams;
  const query = param(params, "q");
  const wanted = param(params, "ver") || "paid";
  const show: Status | "todos" = Object.hasOwn(STATUS, wanted) ? (wanted as Status) : "todos";
  const { page, from, to } = pageRange(params);
  const request = db.rpc("search_orders", { p_query: query }, { count: "exact" })
    .select("*, order_items(id, name, quantity, unit_price_cents)")
    .order("created_at", { ascending: show === "paid" }).order("id").range(from, to);
  if (show !== "todos") request.eq("status", show);
  const { data, count, error } = await request;
  if (error && error.code !== "PGRST103") throw error;
  const orders = data ?? [];
  return (
    <>
      <PageHeader title="Pedidos"><p>Las devoluciones se hacen desde Stripe.</p></PageHeader>
      <SearchForm
        action="/admin/pedidos" query={query} label="Buscar por nombre o correo"
        filters={[{ name: "ver", label: "Ver", value: show, options: [...Object.entries(STATUS), ["todos", "Todos"]] }]}
      />
      {orders.length === 0 ? <p>{show === "paid" && !query ? "No hay pedidos por preparar." : "Ningún pedido coincide."}</p> : (
        <ul className={ROWS}>
          {orders.map((o) => {
            const shipping = shippingLines(o.shipping);
            return (
              <li key={o.id} className="grid gap-x-8 gap-y-3 py-6 md:grid-cols-[1.2fr_1fr_auto]">
                <div>
                  <p>{o.user_id ? <Link href={`/admin/clientes/${o.user_id}`} className={LINK}>{o.customer_email}</Link> : o.customer_email}</p>
                  <p className="text-sm text-tinta-suave">{formatDate(o.created_at)}. Pedido {o.id.slice(0, 8)}</p>
                  <ul className="mt-3">
                    {o.order_items.map((i) => <li key={i.id}>{i.quantity} × {i.name}, {formatPrice(i.unit_price_cents, o.currency)}</li>)}
                  </ul>
                  <p className="mt-1 font-semibold">Total: {formatPrice(o.total_cents, o.currency)}</p>
                </div>
                <address className="not-italic">
                  {shipping.length > 0 ? shipping.map((line, i) => <span key={i} className="block">{line}</span>) : <span className="text-tinta-suave">Sin dirección de envío</span>}
                </address>
                <div className="flex flex-col items-start gap-2 md:items-end">
                  <Badge tone={o.status === "paid" ? "oro" : "suave"}>{STATUS[o.status]}</Badge>
                  {o.status === "paid" && (
                    <ConfirmButton action={fulfillOrder.bind(null, o.id)} trigger="Marcar como enviado" title="¿Marcar como enviado?" confirm="Marcar como enviado" variant="negro">
                      <p>El pedido de {o.customer_email} saldrá de la lista de pendientes.</p>
                    </ConfirmButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pager path="/admin/pedidos" params={{ q: query, ver: show }} page={page} total={count ?? 0} />
    </>
  );
}
