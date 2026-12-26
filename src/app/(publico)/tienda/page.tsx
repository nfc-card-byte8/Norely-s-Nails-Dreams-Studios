import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/ui";
import { supabaseEnv } from "@/lib/env";
import { formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tienda" };

async function getProducts() {
  if (!supabaseEnv) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id, name, description, price_cents, currency")
    .eq("published", true)
    .order("position");
  if (error) throw error;
  return data;
}

export default async function ShopPage() {
  const products = await getProducts();
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <PageHeader title="Tienda" />
      {products.length === 0 ? (
        <EmptyState title="La tienda abrirá pronto">Aquí encontrarás los artículos de la academia.</EmptyState>
      ) : (
        <ul className="divide-y divide-hueso-hondo border-y border-hueso-hondo">
          {products.map((product) => (
            <li key={product.id} className="py-6">
              <h2 className="text-titular-s">{product.name}</h2>
              <p className="mt-1 max-w-prose text-tinta-suave">{product.description}</p>
              <p className="mt-2 font-semibold">{formatPrice(product.price_cents, product.currency)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
