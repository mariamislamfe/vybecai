"use client";

import { useEffect } from "react";
import { trackPurchase } from "@/lib/pixels-client";

/* Fires Purchase / CompletePayment once per order number; reloads are ignored. */
export default function PurchaseTracker({ number, total, items }: { number: string; total: number; items: { id: string; name: string; price: number; quantity: number }[] }) {
  useEffect(() => {
    // wait one tick: on a fresh load the layout's <Pixels> installs after this effect runs
    const t = setTimeout(() => {
      if (window.__vyPixels) trackPurchase(number, items, total);
    }, 0);
    return () => clearTimeout(t);
  }, [number, total, items]);
  return null;
}
