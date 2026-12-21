import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowIcon, BackIcon } from "@/components/store/Icons";
import { ProductGrid } from "@/components/store/ProductCard";
import { getBrand, getBrandProducts, getBrandSections, getCategoryWithBrands, getNavCategories } from "@/lib/catalog";
import { onAccent } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/b/[slug]">): Promise<Metadata> {
  const b = await getBrand((await params).slug);
  if (!b) return { title: "Not found" };
  return { title: b.name, description: b.description || `${b.name} on VYBECAI.` };
}

export default async function BrandPage({ params, searchParams }: PageProps<"/b/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const brand = await getBrand(slug);
  if (!brand) notFound();

  const wanted = typeof sp.c === "string" ? sp.c : undefined;
  // a brand can sell in more than one category; the one you came from is pre-selected
  const current = brand.categories.find((c) => c.slug === wanted) ?? (brand.categories.length === 1 ? brand.categories[0] : undefined);
  const sections = await getBrandSections(brand.id, current?.id);
  const section = sections.find((x) => x.slug === sp.s) ?? null;
  const [products, siblings, nav] = await Promise.all([
    getBrandProducts(brand.id, current?.id, section?.id),
    current ? getCategoryWithBrands(current.slug) : null,
    getNavCategories(),
  ]);
  const otherBrands = siblings?.brands.filter((b) => b.id !== brand.id) ?? [];
  const otherCats = nav.filter((c) => c.slug !== current?.slug);
  const on = onAccent(brand.accent);

  return (
    <div style={{ "--accent": brand.accent, "--on-accent": on } as React.CSSProperties}>
      {/* brand-themed header band */}
      <section className="relative overflow-hidden bg-[var(--accent)] pt-[68px] text-[var(--on-accent)]">
        {brand.cover && (
          <Image src={brand.cover} alt="" fill priority sizes="100vw" className="object-cover opacity-35 mix-blend-luminosity" />
        )}
        <div className="wrap relative pt-8 pb-12 md:pt-12 md:pb-16">
          <Link
            href={current ? `/c/${current.slug}` : "/#categories"}
            className="eyebrow inline-flex min-h-11 items-center gap-2 opacity-80 hover:opacity-100"
          >
            <BackIcon /> {current ? `All ${current.name.toLowerCase()} brands` : "All categories"}
          </Link>
          <div className="mt-8 flex flex-wrap items-end gap-6 md:gap-10">
            <span className="relative h-20 w-36 shrink-0 overflow-hidden rounded-2xl border-4 border-white/80 bg-white md:h-28 md:w-48">
              {brand.logo && <Image src={brand.logo} alt={`${brand.name} logo`} fill sizes="192px" className="object-contain p-3" />}
            </span>
            {/* the name gets its own line on phones, and words are never split; a long name pushes the
                description to the next line instead of running under it */}
            <div className="w-full min-w-0 md:w-auto md:min-w-min md:flex-1">
              <p className="eyebrow opacity-80">On VYBECAI</p>
              <h1 className="mt-2 text-[clamp(34px,6vw,96px)] leading-[0.95] font-bold tracking-[-0.02em] [overflow-wrap:normal] [text-wrap:balance]" style={{ fontStretch: "112%" }}>
                {brand.name}
              </h1>
            </div>
            {brand.description && <p className="max-w-sm text-sm leading-relaxed opacity-90">{brand.description}</p>}
          </div>
        </div>
      </section>

      {/* category tabs, when the brand sells in more than one */}
      {brand.categories.length > 1 && (
        <nav aria-label={`${brand.name} categories`} className="border-b border-line">
          <ul className="wrap flex gap-2 overflow-x-auto py-3">
            <li>
              <Link href={`/b/${brand.slug}`} aria-current={!current ? "page" : undefined} className={`btn min-h-11 px-5 ${!current ? "bg-[var(--accent)] text-[var(--on-accent)]" : "btn-ghost"}`}>
                Everything
              </Link>
            </li>
            {brand.categories.map((c) => (
              <li key={c.id}>
                <Link href={`/b/${brand.slug}?c=${c.slug}`} aria-current={current?.id === c.id ? "page" : undefined} className={`btn min-h-11 px-5 ${current?.id === c.id ? "bg-[var(--accent)] text-[var(--on-accent)]" : "btn-ghost"}`}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <section className="wrap pt-10" aria-label={`${brand.name} products`}>
        {/* the brand's own sections, e.g. Women / Men / Unisex */}
        {sections.length > 1 && (
          <nav aria-label={`Filter ${brand.name}`} className="-mx-4 mb-8 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
            <ul className="flex w-max gap-2">
              {[{ slug: null as string | null, name: "All", n: sections.reduce((a, x) => a + x.n, 0) }, ...sections].map((x) => {
                const on = (section?.slug ?? null) === x.slug;
                const q = new URLSearchParams();
                if (current) q.set("c", current.slug);
                if (x.slug) q.set("s", x.slug);
                return (
                  <li key={x.slug ?? "all"}>
                    <Link
                      href={`/b/${brand.slug}${q.size ? `?${q}` : ""}`}
                      scroll={false}
                      aria-current={on ? "page" : undefined}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors ${
                        on ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-line hover:border-ink"
                      }`}
                    >
                      {x.name}
                      <span className={`text-xs ${on ? "opacity-80" : "text-muted"}`}>{x.n}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
        <div className="mb-8 flex items-center justify-between">
          <p className="eyebrow text-muted">
            {products.length} product{products.length === 1 ? "" : "s"}
            {section ? ` · ${section.name}` : current ? ` · ${current.name}` : ""}
          </p>
          <p className="eyebrow hidden text-muted sm:block">Everything goes into one bag</p>
        </div>
        {products.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line p-12 text-center">
            <p className="display text-3xl">Nothing here yet.</p>
            <p className="mt-2 text-sm text-muted">{brand.name} hasn&apos;t added products{current ? ` in ${current.name.toLowerCase()}` : ""} yet.</p>
          </div>
        ) : (
          <ProductGrid items={products} showBrand={false} eagerFirst={2} />
        )}
      </section>

      {/* the way back out: another brand, or another category */}
      {(otherBrands.length > 0 || otherCats.length > 0) && (
        <section className="wrap pt-24" aria-labelledby="next-h">
          <h2 id="next-h" className="display text-[clamp(26px,4vw,54px)]">Done here? Keep shopping.</h2>
          <p className="mt-3 text-sm text-muted">Your bag stays with you across every brand.</p>
          <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2">
            {otherBrands.length > 0 && current && (
              <div>
                <p className="eyebrow mb-4 text-muted">More {current.name.toLowerCase()} brands</p>
                <ul className="divide-y divide-line border-y border-line">
                  {otherBrands.map((b) => (
                    <li key={b.id}>
                      <Link href={`/b/${b.slug}?c=${current.slug}`} className="group flex min-h-16 items-center gap-4 py-3">
                        <span className="relative h-10 w-16 shrink-0 overflow-hidden rounded-xl bg-paper">
                          {b.logo && <Image src={b.logo} alt="" fill sizes="64px" className="object-contain p-1" />}
                        </span>
                        <span className="flex-1 font-medium">{b.name}</span>
                        <span className="size-2 rounded-full" style={{ background: b.accent }} />
                        <ArrowIcon className="size-4 transition-transform duration-500 group-hover:translate-x-1" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {otherCats.length > 0 && (
              <div>
                <p className="eyebrow mb-4 text-muted">Other categories</p>
                <ul className="divide-y divide-line border-y border-line">
                  {otherCats.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/c/${c.slug}`} className="group flex min-h-16 items-center justify-between py-3">
                        <span className="display text-2xl">{c.name}</span>
                        <ArrowIcon className="size-4 transition-transform duration-500 group-hover:translate-x-1" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
