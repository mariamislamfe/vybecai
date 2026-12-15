"use client";

import Link from "next/link";
import { egp } from "@/lib/format";
import BagLines from "./BagLines";
import { useCart } from "./CartProvider";
import { useQuote } from "./useQuote";

export default function BagView({ categories }: { categories: { slug: string; name: string }[] }) {
  const { items, ready } = useCart();
  const { quote, loading, error } = useQuote();
  const blocked = !!quote?.lines.some((l) => l.issue);
  const brandCount = new Set(quote?.lines.map((l) => l.brandName)).size;

  return (
    <div className="wrap pt-[100px] md:pt-[120px]">
      <h1 className="display text-[clamp(34px,9vw,96px)]">Your bag</h1>

      {ready && items.length === 0 ? (
        <div className="mt-10 max-w-xl">
          <p className="text-muted">Nothing here yet. Start with a category — everything you pick, from any brand, lands in this one bag.</p>
          <ul className="mt-8 flex flex-wrap gap-2">
            {categories.map((c) => (
              <li key={c.slug}><Link href={`/c/${c.slug}`} className="btn btn-ghost">{c.name}</Link></li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
          <div>
            {quote ? (
              <>
                <p className="eyebrow mb-6 text-muted">
                  {quote.itemCount} item{quote.itemCount === 1 ? "" : "s"} from {brandCount} brand{brandCount === 1 ? "" : "s"} · one checkout
                </p>
                <BagLines lines={quote.lines} />
              </>
            ) : (
              <div className="h-64 animate-pulse rounded-3xl bg-paper" aria-busy="true" />
            )}
            {error && <p className="mt-4 text-sm text-bad">{error}</p>}
          </div>

          {quote && quote.lines.length > 0 && (
            <aside className={`h-fit rounded-3xl border border-line p-6 lg:sticky lg:top-24 ${loading ? "opacity-70" : ""}`} aria-label="Summary">
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between"><dt>Subtotal</dt><dd dir="ltr">{egp(quote.subtotal)}</dd></div>
                <div className="flex justify-between">
                  <dt>Delivery</dt>
                  <dd dir="ltr">{quote.shipping === 0 ? "Free" : egp(quote.shipping)}</dd>
                </div>
                {quote.shipping > 0 && quote.freeShippingOver > 0 && (
                  <p className="text-xs text-muted">
                    Free delivery on orders over <span dir="ltr">{egp(quote.freeShippingOver)}</span>.
                  </p>
                )}
                <div className="flex justify-between border-t border-line pt-4 text-base font-semibold"><dt>Total</dt><dd dir="ltr">{egp(quote.total)}</dd></div>
              </dl>
              {blocked ? (
                <button className="btn btn-solid mt-6 w-full" disabled>Fix the items marked in red</button>
              ) : (
                <Link href="/checkout" className="btn btn-solid mt-6 w-full">Checkout</Link>
              )}
              <p className="mt-3 text-center text-xs text-muted">Cash on delivery · No account needed</p>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
