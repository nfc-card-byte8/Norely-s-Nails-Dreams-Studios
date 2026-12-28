"use client";

import Link from "next/link";
import { Button } from "@/components/ui";
import { MAX_UNITS } from "./cart";
import type { Product } from "./products";
import { setQuantity, useCart } from "./use-cart";

export function AddToCart({ product }: { product: Pick<Product, "id" | "name" | "priceCents" | "stock"> }) {
  const cart = useCart();
  const inCart = cart?.[product.id] ?? 0;

  if (product.priceCents === null) {
    return (
      <Link href="/contacto" className="inline-flex min-h-11 items-center font-semibold text-oro-hondo underline underline-offset-4">
        Consultar precio
      </Link>
    );
  }
  if (product.stock === 0) return <p className="flex min-h-11 items-center text-tinta-suave">Agotado</p>;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <Button
        type="button"
        aria-label={`Añadir ${product.name} a la cesta`}
        disabled={!cart || inCart >= Math.min(product.stock, MAX_UNITS)}
        onClick={() => setQuantity(product.id, inCart + 1)}
      >
        Añadir a la cesta
      </Button>
      <p role="status" className="text-sm text-tinta-suave">{inCart > 0 && `${inCart} en la cesta`}</p>
    </div>
  );
}
