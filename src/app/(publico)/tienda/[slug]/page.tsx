import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PageHeader } from "@/components/ui";
import { AddToCart } from "@/features/tienda/add-to-cart";
import { ProductImage } from "@/features/tienda/product-image";
import { getProducts } from "@/features/tienda/products";
import { formatPrice } from "@/lib/format";

const getProduct = cache(async (slug: string) => {
  const [product] = await getProducts(slug);
  if (!product) notFound();
  return product;
});

export async function generateMetadata({ params }: PageProps<"/tienda/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  return { title: product.name, description: product.description.slice(0, 160) || undefined };
}

export default async function ProductPage({ params }: PageProps<"/tienda/[slug]">) {
  const product = await getProduct((await params).slug);
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-14">
      <ProductImage url={product.imageUrl} sizes="(min-width: 48rem) 34rem, 100vw" />
      <div>
        <PageHeader title={product.name}>{formatPrice(product.priceCents, product.currency)}</PageHeader>
        <AddToCart product={product} />
        {product.description && <p className="mt-8 max-w-prose whitespace-pre-line">{product.description}</p>}
      </div>
    </div>
  );
}
