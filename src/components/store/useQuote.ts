"use client";

import { useEffect, useState } from "react";
import { useCart } from "./CartProvider";

export type QuoteLine = {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  variantName: string;
  optionName: string;
  brandName: string;
  brandSlug: string;
  brandAccent: string;
  categoryName: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  stock: number;
  issue: null | "unavailable" | "out_of_stock" | "reduced";
};
export type Quote = {
  lines: QuoteLine[];
  missing: string[];
  subtotal: number;
  discount: number;
  coupon: { code: string; label: string } | null;
  couponError: string | null;
  shipping: number;
  total: number;
  freeShippingOver: number;
  itemCount: number;
};

/* Server-priced view of the bag. Re-runs whenever the bag (or the discount code) changes. */
export function useQuote(enabled = true, code = "") {
  const { items, ready, sync } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = items.map((i) => `${i.variantId}:${i.quantity}`).join(",") + `|${code}`;

  useEffect(() => {
    if (!enabled || !ready) return;
    if (!items.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- empty bag needs no request
      setQuote({ lines: [], missing: [], subtotal: 0, discount: 0, coupon: null, couponError: null, shipping: 0, total: 0, freeShippingOver: 0, itemCount: 0 });
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    fetch("/api/cart/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })), code: code || undefined }),
      signal: ctrl.signal,
    })
      .then(async (r) => {
        if (r.ok) return r.json();
        const data = await r.json().catch(() => ({}));
        return Promise.reject(new Error(data.error || "quote failed"));
      })
      .then((q: Quote) => {
        setQuote(q);
        setError(null);
        // drop products that no longer exist; refresh display snapshots with server prices
        if (q.missing.length) {
          sync(
            items
              .filter((i) => !q.missing.includes(i.variantId))
              .map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          );
        }
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message && e.message !== "quote failed" && e.message !== "Failed to fetch" ? e.message : "Couldn't refresh prices. Check your connection.");
      })
      .finally(() => setLoading(false));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures the bag contents
  }, [key, ready, enabled]);

  return { quote, loading, error };
}
