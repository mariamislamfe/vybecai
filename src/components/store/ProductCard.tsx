import Image from "next/image";
import Link from "next/link";
import { egp } from "@/lib/format";
import type { ProductCard as Card } from "@/lib/catalog";
import WishButton from "./WishButton";

export default function ProductCard({ p, showBrand = true, priority = false }: { p: Card; showBrand?: boolean; priority?: boolean }) {
  const onSale = p.compareAt && p.compareAt > p.price;
  return (
    <div className="relative">
    <Link href={`/p/${p.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-paper">
        {p.image ? (
          <Image
            src={p.image.url}
            alt={p.name}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
            className={`object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04] ${p.inStock ? "" : "opacity-50 grayscale"}`}
          />
        ) : (
          <div className="grid h-full place-items-center text-xs text-muted">No photo yet</div>
        )}
        {!p.inStock ? (
          <span className="eyebrow absolute start-3 top-3 rounded-full bg-white px-3 py-1.5 text-[10px]">Sold out</span>
        ) : onSale ? (
          <span className="eyebrow absolute start-3 top-3 rounded-full bg-pink px-3 py-1.5 text-[10px]">Sale</span>
        ) : null}
        <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100" style={{ background: p.brand.accent }} />
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {showBrand && (
            <p className="eyebrow mb-1 flex items-center gap-1.5 text-[10px] text-muted">
              <span className="size-1.5 rounded-full" style={{ background: p.brand.accent }} />
              <span className="truncate">{p.brand.name}</span>
            </p>
          )}
          <h3 className="line-clamp-2 text-sm font-medium break-words">{p.name}</h3>
        </div>
        <p className="shrink-0 text-end text-sm" dir="ltr">
          {p.fromPrice && <span className="me-1 text-[10px] text-muted">from</span>}
          <span className="font-medium">{egp(p.price)}</span>
          {onSale && <span className="block text-xs text-muted line-through">{egp(p.compareAt!)}</span>}
        </p>
      </div>
    </Link>
    {/* outside the link: a button can't sit inside one */}
    <WishButton id={p.id} name={p.name} />
    </div>
  );
}

export function ProductGrid({ items, showBrand = true, eagerFirst = 0 }: { items: Card[]; showBrand?: boolean; eagerFirst?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-6">
      {items.map((p, i) => (
        <ProductCard key={p.id} p={p} showBrand={showBrand} priority={i < eagerFirst} />
      ))}
    </div>
  );
}
