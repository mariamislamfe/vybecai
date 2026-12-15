import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProductGrid } from "@/components/store/ProductCard";
import { getNavCategories, searchCatalog } from "@/lib/catalog";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const raw = (await searchParams).q;
  const q = (typeof raw === "string" ? raw : "").trim().slice(0, 80);
  const [res, cats] = await Promise.all([q.length >= 2 ? searchCatalog(q) : null, getNavCategories()]);

  return (
    <div className="wrap pt-[100px] md:pt-[120px]">
      <form role="search" action="/search" className="max-w-2xl">
        <label htmlFor="q" className="label mb-3 block">Search VYBECAI</label>
        <div className="flex gap-2">
          <input id="q" name="q" type="search" defaultValue={q} maxLength={80} placeholder="Hoodies, oud, whey, a brand…" className="field rounded-full px-5" />
          <button className="btn btn-solid shrink-0">Search</button>
        </div>
      </form>

      {!q ? (
        <p className="mt-10 text-sm text-muted">Type at least two letters.</p>
      ) : q.length < 2 ? (
        <p className="mt-10 text-sm text-muted">Type at least two letters.</p>
      ) : (
        <>
          <h1 className="display mt-14 text-[clamp(32px,5vw,64px)] break-words">
            {res!.total + res!.brands.length === 0 ? "No results" : "Results"} for “{q}”
          </h1>

          {res!.brands.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-3">
              {res!.brands.map((b) => (
                <li key={b.id}>
                  <Link href={`/b/${b.slug}`} className="flex min-h-12 items-center gap-3 rounded-full border border-line py-1.5 ps-1.5 pe-5 hover:border-ink">
                    <span className="relative h-9 w-14 overflow-hidden rounded-full bg-paper">{b.logo && <Image src={b.logo} alt="" fill sizes="56px" className="object-contain p-1" />}</span>
                    <span className="text-sm font-medium">{b.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {res!.total > 0 ? (
            // one shelf per brand: brands are never mixed in one grid
            <div className="mt-12 space-y-16">
              {res!.groups.map((g) => (
                <section key={g.brand.slug} aria-labelledby={`sr-${g.brand.slug}`}>
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                    <h2 id={`sr-${g.brand.slug}`} className="flex items-center gap-3 text-lg font-semibold" style={{ fontStretch: "112%" }}>
                      <span className="size-2.5 rounded-full" style={{ background: g.brand.accent }} aria-hidden="true" />
                      {g.brand.name}
                      <span className="text-sm font-normal text-muted">{g.items.length}</span>
                    </h2>
                    <Link href={`/b/${g.brand.slug}`} className="eyebrow inline-flex min-h-11 items-center text-muted hover:text-ink">Visit brand →</Link>
                  </div>
                  <ProductGrid items={g.items} />
                </section>
              ))}
            </div>
          ) : (
            res!.brands.length === 0 && (
              <div className="mt-8">
                <p className="text-sm text-muted">Check the spelling, or start from a category:</p>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {cats.map((c) => (
                    <li key={c.slug}><Link href={`/c/${c.slug}`} className="btn btn-ghost">{c.name}</Link></li>
                  ))}
                </ul>
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
