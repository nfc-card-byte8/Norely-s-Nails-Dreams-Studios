import { ShopNav } from "@/features/tienda/shop-nav";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ShopNav />
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">{children}</div>
    </>
  );
}
