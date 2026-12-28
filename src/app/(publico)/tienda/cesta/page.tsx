import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { CartView } from "@/features/tienda/cart-view";
import { getProducts } from "@/features/tienda/products";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Cesta" };

export default async function CartPage() {
  const [products, user] = await Promise.all([getProducts(), getCurrentUser()]);
  return (
    <>
      <PageHeader title="Cesta" />
      <CartView products={products} signedIn={user !== null} />
    </>
  );
}
