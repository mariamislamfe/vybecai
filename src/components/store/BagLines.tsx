"use client";

import Image from "next/image";
import Link from "next/link";
import { egp } from "@/lib/format";
import { useCart } from "./CartProvider";
import type { QuoteLine } from "./useQuote";

/* Bag lines grouped by brand — one bag, many brands. */
export default function BagLines({ lines, compact = false, onNavigate }: { lines: QuoteLine[]; compact?: boolean; onNavigate?: () => void }) {
  const { setQuantity, remove } = useCart();
  const groups = new Map<string, QuoteLine[]>();
  for (const l of lines) groups.set(l.brandName, [...(groups.get(l.brandName) ?? []), l]);

  return (
    <div className="space-y-7">
      {[...groups].map(([brand, ls]) => (
        <section key={brand} aria-label={brand}>
          <Link href={`/b/${ls[0].brandSlug}`} onClick={onNavigate} className="eyebrow mb-3 inline-flex min-h-11 items-center gap-2 text-ink/80 hover:text-ink">
            <span className="size-2 rounded-full" style={{ background: ls[0].brandAccent }} />
            {brand}
          </Link>
          <ul className="divide-y divide-line border-y border-line">
            {ls.map((l) => {
              const soldOut = l.issue === "out_of_stock" || l.issue === "unavailable";
              return (
                <li key={l.variantId} className="flex gap-4 py-4">
                  <Link href={`/p/${l.productSlug}`} onClick={onNavigate} className="relative block aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-lg bg-paper sm:w-24">
                    {l.image && <Image src={l.image} alt={l.productName} fill sizes="96px" className={`object-cover ${soldOut ? "opacity-40" : ""}`} />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/p/${l.productSlug}`} onClick={onNavigate} className="line-clamp-2 text-sm font-medium break-words hover:underline">
                          {l.productName}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted">
                          {l.optionName}: {l.variantName}
                        </p>
                      </div>
                      <p className="text-sm font-medium whitespace-nowrap" dir="ltr">{egp(l.unitPrice * l.quantity)}</p>
                    </div>
                    {soldOut ? (
                      <p className="mt-2 text-xs font-medium text-bad">{l.issue === "unavailable" ? "No longer available" : "Sold out"} — remove it to check out.</p>
                    ) : l.issue === "reduced" ? (
                      <p className="mt-2 text-xs font-medium text-warn">Only {l.stock} left — lower the quantity to check out.</p>
                    ) : null}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      {!soldOut ? (
                        <div className="inline-flex items-center rounded-full border border-line" role="group" aria-label={`Quantity of ${l.productName}`}>
                          <button className="grid size-11 place-items-center text-lg disabled:opacity-30" aria-label="Decrease quantity" disabled={l.quantity <= 1} onClick={() => setQuantity(l.variantId, l.quantity - 1)}>−</button>
                          <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{l.quantity}</span>
                          <button className="grid size-11 place-items-center text-lg disabled:opacity-30" aria-label="Increase quantity" disabled={l.quantity >= Math.min(20, l.stock)} onClick={() => setQuantity(l.variantId, l.quantity + 1)}>+</button>
                        </div>
                      ) : (
                        <span />
                      )}
                      <button className={`min-h-11 px-2 text-xs underline underline-offset-4 hover:text-bad ${compact ? "" : ""}`} onClick={() => remove(l.variantId)}>
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
