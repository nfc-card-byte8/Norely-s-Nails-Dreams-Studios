import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AddForm, ItemList } from "@/features/admin/contenido/parts";
import { adminClient, must, param } from "@/features/admin/server";
import { SearchForm } from "@/features/admin/ui";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Artículos" };

export default async function ProductsPage({ searchParams }: PageProps<"/admin/articulos">) {
  const { db } = await adminClient();
  const query = param(await searchParams, "q");
  const products = must(await db.rpc("search_products", { p_query: query }).select("*").order("position").order("created_at"));
  return (
    <>
      <PageHeader title="Artículos de la tienda" />
      <SearchForm action="/admin/articulos" query={query} label="Buscar artículos" />
      {query && products.length === 0 ? (
        <p>Ningún artículo coincide con «{query}».</p>
      ) : (
        <ItemList
          kind="product"
          items={products.map((p) => ({
            id: p.id,
            title: p.name,
            published: p.published,
            detail: `${formatPrice(p.price_cents, p.currency)}. ${p.stock === 0 ? "Agotado" : `Quedan ${p.stock}`}.`,
          }))}
        />
      )}
      <AddForm kind="product" label="Añadir artículo" />
    </>
  );
}
