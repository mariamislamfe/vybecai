"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ProductCard } from "@/lib/catalog";
import { HeartIcon } from "./Icons";
import { ProductGrid } from "./ProductCard";
import { removeWish, useWishlist } from "./wishlist";

/** The saved products with today's prices; anything removed from the store quietly drops off the list. */
export default function WishlistView() {
  const ids = useWishlist();
  const [items, setItems] = useState<ProductCard[] | null>(null);
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const key = ids.join(",");

  useEffect(() => {
    // the list is read from this browser after the page loads
    const t = setTimeout(() => setLoaded(true), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (!ids.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- nothing saved: nothing to ask the server
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    fetch("/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }), signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
      .then((d: { items: ProductCard[] }) => {
        setItems(d.items);
        setError(false);
        // products no longer on sale leave the list
        const live = new Set(d.items.map((p) => p.id));
        ids.filter((id) => !live.has(id)).forEach(removeWish);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(true);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures the list
  }, [key, loaded]);

  if (error) return <p role="alert" className="mt-10 text-sm text-bad">Couldn&apos;t load your wishlist. Check your connection and refresh.</p>;
  if (!items) return <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-paper" />)}</div>;
  if (!items.length) {
    return (
      <div className="mt-10 rounded-3xl border border-dashed border-line p-10 text-center">
        <HeartIcon className="mx-auto size-8 text-muted" />
        <p className="display mt-4 text-3xl">Nothing saved yet.</p>
        <p className="mt-2 text-sm text-muted">Tap the heart on any product to keep it here.</p>
        <Link href="/" className="btn btn-solid mt-6">Start shopping</Link>
      </div>
    );
  }
  // keep the order the shopper saved them in, newest first
  const shown = items.filter((p) => ids.includes(p.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  return (
    <div className="mt-10">
      <p className="mb-6 text-sm text-muted">{shown.length} saved</p>
      <ProductGrid items={shown} />
    </div>
  );
}
