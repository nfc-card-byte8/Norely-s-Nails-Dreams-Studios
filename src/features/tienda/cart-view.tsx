"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink, EmptyState } from "@/components/ui";
import type { StartResult } from "@/features/pagos/checkout";
import { CheckoutFrame, PaymentDialog } from "@/features/pagos/payment-dialog";
import { formatPrice } from "@/lib/format";
import { startOrderPayment } from "./actions";
import { MAX_UNITS } from "./cart";
import { ProductImage } from "./product-image";
import type { Product } from "./products";
import { setQuantity, useCart } from "./use-cart";

const STEP = "inline-flex size-11 items-center justify-center rounded-full border border-campo text-xl disabled:opacity-40";

export function CartView({ products, signedIn }: { products: Product[]; signedIn: boolean }) {
  const cart = useCart();
  const [paying, setPaying] = useState(false);
  const [result, setResult] = useState<StartResult | null>(null);

  if (!cart) return <p className="text-tinta-suave">Cargando la cesta…</p>;
  // Lo que se retiró de la tienda o se quedó sin precio deja de contar.
  const lines = products.flatMap((product) =>
    cart[product.id] && product.priceCents !== null
      ? [{ product, quantity: cart[product.id], price: product.priceCents }]
      : [],
  );
  if (lines.length === 0) {
    return (
      <EmptyState title="Tu cesta está vacía" action={<ButtonLink href="/tienda">Ver artículos</ButtonLink>}>
        Añade artículos de la tienda y págalos aquí.
      </EmptyState>
    );
  }
  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const short = lines.some((line) => line.quantity > line.product.stock);

  async function pay() {
    setPaying(true);
    setResult(null);
    try {
      setResult(await startOrderPayment(lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity }))));
    } catch {
      setResult({ error: "Se ha perdido la conexión. Prueba otra vez." });
    }
  }

  return (
    <div className="max-w-3xl">
      <ul className="divide-y divide-hueso-hondo border-y border-hueso-hondo">
        {lines.map(({ product, quantity, price }) => (
          <li key={product.id} className="grid grid-cols-[5rem_1fr] gap-x-5 gap-y-3 py-5 sm:grid-cols-[6rem_1fr_auto]">
            <ProductImage url={product.imageUrl} sizes="6rem" />
            <div>
              <h2 className="text-titular-s">
                <Link href={`/tienda/${product.slug}`} className="hover:underline underline-offset-4">{product.name}</Link>
              </h2>
              <p className="mt-1">{formatPrice(price * quantity, product.currency)}</p>
              {quantity > product.stock && (
                <p className="mt-1 text-sm text-lacre">
                  {product.stock === 0 ? "Agotado. Quítalo para seguir." : `Solo quedan ${product.stock}.`}
                </p>
              )}
            </div>
            <div className="col-start-2 flex items-center gap-2 sm:col-start-3">
              <button type="button" className={STEP} aria-label={`Quitar una unidad de ${product.name}`} onClick={() => setQuantity(product.id, quantity - 1)}>
                −
              </button>
              <span className="min-w-8 text-center font-semibold" aria-live="polite">{quantity}</span>
              <button
                type="button"
                className={STEP}
                aria-label={`Añadir una unidad de ${product.name}`}
                disabled={quantity >= Math.min(product.stock, MAX_UNITS)}
                onClick={() => setQuantity(product.id, quantity + 1)}
              >
                +
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xl font-semibold">Total: {formatPrice(total, lines[0].product.currency)}</p>
        {signedIn ? (
          <Button type="button" disabled={short} onClick={pay}>Pagar</Button>
        ) : (
          <ButtonLink href="/entrar?next=/tienda/cesta">Entrar para pagar</ButtonLink>
        )}
      </div>
      {paying && (
        <PaymentDialog title="Pagar el pedido" onClose={() => setPaying(false)}>
          <CheckoutFrame result={result} />
        </PaymentDialog>
      )}
    </div>
  );
}
