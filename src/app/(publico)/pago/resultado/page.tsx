import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Stripe from "stripe";
import { Nail } from "@/components/nail";
import { ButtonLink, PageHeader } from "@/components/ui";
import { syncSession } from "@/features/pagos/settle";
import { getStripe } from "@/features/pagos/stripe";
import { ClearCart } from "@/features/tienda/clear-cart";
import { safeNext } from "@/lib/auth/redirect";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Resultado del pago" };

/** Stripe trae aquí al terminar. Confirma el pago sin esperar al webhook. */
export default async function PaymentResultPage({ searchParams }: PageProps<"/pago/resultado">) {
  const query = await searchParams;
  const sessionId = typeof query.sesion === "string" ? query.sesion : "";
  const returnTo = safeNext(query.volver) ?? "/alumna";
  const user = await requireUser(
    `/pago/resultado?sesion=${encodeURIComponent(sessionId)}&volver=${encodeURIComponent(returnTo)}`,
  );
  const config = getStripe();
  if (!config || !sessionId.startsWith("cs_")) notFound();

  let session: Stripe.Checkout.Session;
  try {
    session = await config.stripe.checkout.sessions.retrieve(sessionId);
  } catch (error) {
    if (error instanceof Stripe.errors.StripeInvalidRequestError) notFound();
    throw error;
  }
  if (session.metadata?.user_id !== user.id) notFound();

  const state = await syncSession(session);
  const isOrder = returnTo === "/tienda/pedidos";

  if (state === "paid" || state === "processing") {
    const paid = state === "paid";
    return (
      <div className="mx-auto flex max-w-6xl gap-8 px-5 py-12 sm:py-16">
        {isOrder && <ClearCart />}
        <Nail value={paid ? 100 : 50} className="h-40 shrink-0" />
        <div>
          <PageHeader title={paid ? "Pago recibido" : "Tu banco está confirmando el pago"}>
            {paid
              ? isOrder
                ? "Tu pedido está confirmado. Lo prepararemos y lo enviaremos a la dirección que has indicado."
                : "El contenido ya está abierto."
              : isOrder
                ? "Puede tardar unos días. Prepararemos tu pedido en cuanto se confirme."
                : "Puede tardar unos días. El contenido se abrirá solo en cuanto se confirme."}
          </PageHeader>
          <ButtonLink href={returnTo}>{isOrder ? "Ver mis pedidos" : paid ? "Ir a las clases" : "Volver"}</ButtonLink>
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <PageHeader title="El pago no se ha completado">No se te ha cobrado nada. Puedes intentarlo otra vez.</PageHeader>
      <ButtonLink href={isOrder ? "/tienda/cesta" : returnTo}>{isOrder ? "Volver a la cesta" : "Volver"}</ButtonLink>
    </div>
  );
}
