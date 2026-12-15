"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { egp } from "@/lib/format";
import { useCart } from "./CartProvider";
import { useQuote } from "./useQuote";
import BagLines from "./BagLines";
import { CloseIcon } from "./Icons";

export default function CartDrawer({ categories }: { categories: { slug: string; name: string }[] }) {
  const { open, setOpen, items, ready } = useCart();
  const { quote, loading, error } = useQuote(open);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
     
    setOpen(false);
  }, [pathname, setOpen]);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  const blocked = !!quote?.lines.some((l) => l.issue);
  const remaining = quote && quote.freeShippingOver > 0 ? quote.freeShippingOver - quote.subtotal : 0;

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-ink/30 transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        inert={!open}
        className={`absolute inset-y-0 end-0 flex w-full max-w-[460px] flex-col bg-white shadow-2xl transition-transform duration-500 ease-[var(--ease-out-expo)] ${
          open ? "translate-x-0" : "translate-x-full rtl:-translate-x-full"
        }`}
      >
        <div className="flex h-[68px] items-center justify-between border-b border-line px-6">
          <p className="eyebrow">Your bag {ready && items.length > 0 && <span className="text-muted">· {items.reduce((s, i) => s + i.quantity, 0)}</span>}</p>
          <button ref={closeRef} className="grid size-11 place-items-center rounded-full hover:bg-ink/5" aria-label="Close bag" onClick={() => setOpen(false)}>
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {ready && items.length === 0 ? (
            <div className="flex h-full flex-col items-start justify-center">
              <p className="display text-4xl">Your bag is empty.</p>
              <p className="mt-3 text-sm text-muted">Pick a category to start — everything you add lands in this one bag.</p>
              <ul className="mt-8 w-full divide-y divide-line border-y border-line">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/c/${c.slug}`} className="flex min-h-14 items-center justify-between text-sm font-medium" onClick={() => setOpen(false)}>
                      {c.name} <span aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : !quote ? (
            <div className="space-y-4" aria-busy="true">
              {[0, 1].map((i) => (
                <div key={i} className="flex gap-4">
                  <div className="aspect-[4/5] w-24 animate-pulse rounded-lg bg-paper" />
                  <div className="flex-1 space-y-2 pt-2"><div className="h-3 w-2/3 animate-pulse rounded bg-paper" /><div className="h-3 w-1/3 animate-pulse rounded bg-paper" /></div>
                </div>
              ))}
            </div>
          ) : (
            <BagLines lines={quote.lines} compact onNavigate={() => setOpen(false)} />
          )}
          {error && <p className="mt-4 text-sm text-bad">{error}</p>}
        </div>

        {quote && quote.lines.length > 0 && (
          <div className={`border-t border-line px-6 py-5 ${loading ? "opacity-70" : ""}`}>
            {remaining > 0 ? (
              <p className="mb-3 text-xs text-muted">
                Add <span dir="ltr">{egp(remaining)}</span> more for free delivery.
              </p>
            ) : quote.freeShippingOver > 0 ? (
              <p className="mb-3 text-xs font-medium text-ok">Free delivery unlocked.</p>
            ) : null}
            <div className="flex items-baseline justify-between">
              <span className="text-sm">Subtotal</span>
              <span className="text-lg font-semibold" dir="ltr">{egp(quote.subtotal)}</span>
            </div>
            <p className="mt-1 text-xs text-muted">Delivery calculated at checkout · Cash on delivery</p>
            <div className="mt-5 grid grid-cols-1 gap-2">
              {blocked ? (
                <button className="btn btn-solid w-full" disabled>Fix the items above to check out</button>
              ) : (
                <Link href="/checkout" className="btn btn-solid w-full" onClick={() => setOpen(false)}>Checkout</Link>
              )}
              <Link href="/cart" className="btn w-full text-ink/70 hover:text-ink" onClick={() => setOpen(false)}>View bag</Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
