import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/ui";
import { AddToCart } from "@/features/tienda/add-to-cart";
import { ProductImage } from "@/features/tienda/product-image";
import { getProducts } from "@/features/tienda/products";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Tienda" };

export default async function ShopPage() {
  const products = await getProducts();
  return (
    <>
      <PageHeader title="Tienda" />
      {products.length === 0 ? (
        <EmptyState title="La tienda abrirá pronto">Aquí encontrarás los artículos de la academia.</EmptyState>
      ) : (
        <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <li key={product.id} className="flex flex-col">
              <Link href={`/tienda/${product.slug}`} className="group">
                <ProductImage url={product.imageUrl} sizes="(min-width: 64rem) 22rem, (min-width: 40rem) 45vw, 100vw" />
                <h2 className="mt-4 text-titular-s underline-offset-4 group-hover:underline">{product.name}</h2>
              </Link>
              <p className="mt-1 mb-4 font-semibold">{formatPrice(product.priceCents, product.currency)}</p>
              <div className="mt-auto">
                <AddToCart product={product} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
