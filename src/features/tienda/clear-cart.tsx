"use client";

import { useEffect } from "react";
import { clearCart } from "./use-cart";

/** Vacía la cesta al confirmarse el pedido. */
export function ClearCart() {
  useEffect(clearCart, []);
  return null;
}
