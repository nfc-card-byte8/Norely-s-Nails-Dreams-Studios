"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseCart, withQuantity } from "./cart";

const KEY = "nnds-cesta";
const CHANGED = "nnds-cesta-cambia";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(CHANGED, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(CHANGED, listener);
  };
}

function save(raw: string) {
  localStorage.setItem(KEY, raw);
  window.dispatchEvent(new Event(CHANGED));
}

export function setQuantity(id: string, quantity: number) {
  save(JSON.stringify(withQuantity(parseCart(localStorage.getItem(KEY)), id, quantity)));
}

export function clearCart() {
  save("{}");
}

/** Nula mientras la página se pinta en el servidor, donde no se conoce la cesta. */
export function useCart() {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) ?? "{}", () => null);
  return useMemo(() => (raw === null ? null : parseCart(raw)), [raw]);
}
