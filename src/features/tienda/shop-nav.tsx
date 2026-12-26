"use client";

import { AreaNav } from "@/components/area-nav";
import { countUnits } from "./cart";
import { useCart } from "./use-cart";

export function ShopNav() {
  const units = countUnits(useCart() ?? {});
  return (
    <AreaNav
      name="Tienda"
      items={[
        { href: "/tienda", label: "Artículos" },
        { href: "/tienda/cesta", label: units > 0 ? `Cesta (${units})` : "Cesta" },
        { href: "/tienda/pedidos", label: "Mis pedidos" },
      ]}
    />
  );
}
