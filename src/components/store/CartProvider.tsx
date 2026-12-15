"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/* One bag for every brand. Stored in the browser; prices shown here are a snapshot for
   instant display only — the server re-prices everything before checkout. */
export type CartSnapshot = {
  productName: string;
  productSlug: string;
  variantName: string;
  optionName: string;
  brandName: string;
  brandAccent: string;
  image: string | null;
  unitPrice: number;
};
export type CartItem = { variantId: string; quantity: number; snap: CartSnapshot };

type Ctx = {
  items: CartItem[];
  count: number;
  ready: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (variantId: string, quantity: number, snap: CartSnapshot) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  sync: (lines: { variantId: string; quantity: number; snap?: Partial<CartSnapshot> }[]) => void;
};

const CartContext = createContext<Ctx | null>(null);
const KEY = "vy_bag_v1";
const MAX_QTY = 20;

function read(): CartItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((i) => i && typeof i.variantId === "string" && Number.isInteger(i.quantity) && i.quantity > 0 && i.snap)
      .slice(0, 50);
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from storage once
    setItems(read());
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setItems(read());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: CartItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const add = useCallback<Ctx["add"]>(
    (variantId, quantity, snap) => {
      const cur = read();
      const hit = cur.find((i) => i.variantId === variantId);
      const next = hit
        ? cur.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(MAX_QTY, i.quantity + quantity), snap } : i))
        : [...cur, { variantId, quantity: Math.min(MAX_QTY, quantity), snap }];
      commit(next);
    },
    [commit],
  );
  const setQuantity = useCallback<Ctx["setQuantity"]>(
    (variantId, quantity) => commit(read().map((i) => (i.variantId === variantId ? { ...i, quantity: Math.max(1, Math.min(MAX_QTY, quantity)) } : i))),
    [commit],
  );
  const remove = useCallback<Ctx["remove"]>((variantId) => commit(read().filter((i) => i.variantId !== variantId)), [commit]);
  const clear = useCallback(() => commit([]), [commit]);
  /* apply what the server says (removed products, fresh prices) */
  const sync = useCallback<Ctx["sync"]>(
    (lines) => {
      const byId = new Map(lines.map((l) => [l.variantId, l]));
      commit(
        read()
          .filter((i) => byId.has(i.variantId))
          .map((i) => {
            const l = byId.get(i.variantId)!;
            return { ...i, quantity: l.quantity, snap: { ...i.snap, ...l.snap } };
          }),
      );
    },
    [commit],
  );

  const value = useMemo(
    () => ({ items, count: items.reduce((s, i) => s + i.quantity, 0), ready, open, setOpen, add, setQuantity, remove, clear, sync }),
    [items, ready, open, add, setQuantity, remove, clear, sync],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
