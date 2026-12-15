import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowIcon, BackIcon } from "@/components/store/Icons";
import { getCategoryWithBrands, getNavCategories } from "@/lib/catalog";
import { onAccent } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const data = await getCategoryWithBrands((await params).slug);
  if (!data) return { title: "Not found" };
  return { title: data.category.name, description: data.category.tagline || `Local ${data.category.name.toLowerCase()} brands on VYBECAI.` };
}

export default async function CategoryPage({ params }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const data = await getCategoryWithBrands(slug);
  // a category with no brands selling in it isn't shown to shoppers
  if (!data || data.brands.length === 0) notFound();
  const { category, brands } = data;
  const nav = await getNavCategories();
  const others = nav.filter((c) => c.slug !== slug);

  return (
    <div className="pt-[68px]">
      <section className="wrap pt-10 pb-12 md:pt-16 md:pb-16">
        <Link href="/#categories" className="eyebrow inline-flex min-h-11 items-center gap-2 text-muted hover:text-ink">
          <BackIcon /> All categories
        </Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <h1 className="display text-[clamp(32px,9vw,150px)] leading-[0.86] break-words">{category.name}</h1>
          <div className="max-w-sm pb-2">
            {category.tagline && <p className="text-base">{category.tagline}</p>}
            <p className="eyebrow mt-3 text-muted">
              {brands.length} brand{brands.length === 1 ? "" : "s"} · Choose a brand
            </p>
          </div>
        </div>
      </section>

      {/* Brands in this category */}
      <section className="wrap" aria-labelledby="brands-h">
        <h2 id="brands-h" className="sr-only">Brands in {category.name}</h2>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {brands.map((b) => (
              <li key={b.id}>
                <Link
                  href={`/b/${b.slug}?c=${category.slug}`}
                  className="group relative block overflow-hidden rounded-3xl border border-line bg-white"
                  style={{ "--accent": b.accent, "--on-accent": onAccent(b.accent) } as React.CSSProperties}
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-paper">
                    {b.cover && (
                      <Image src={b.cover} alt="" fill sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw" className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]" />
                    )}
                    <span className="absolute inset-0 bg-[var(--accent)] opacity-0 mix-blend-multiply transition-opacity duration-700 group-hover:opacity-25" />
                  </div>
                  <div className="flex items-center gap-4 p-5">
                    <span className="relative -mt-12 h-16 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-sm">
                      {b.logo && <Image src={b.logo} alt="" fill sizes="96px" className="object-contain p-1.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-lg font-semibold" style={{ fontStretch: "112%" }}>{b.name}</h3>
                      <p className="text-xs text-muted">
                        {b.productCount} product{b.productCount === 1 ? "" : "s"} in {category.name.toLowerCase()}
                      </p>
                    </div>
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] transition-transform duration-500 group-hover:-rotate-45">
                      <ArrowIcon />
                    </span>
                  </div>
                  {b.description && <p className="line-clamp-2 px-5 pb-5 text-sm text-muted">{b.description}</p>}
                </Link>
              </li>
            ))}
          </ul>
      </section>

      {others.length > 0 && (
        <nav className="wrap pt-24" aria-label="Other categories">
          <p className="eyebrow mb-5 text-muted">Keep going</p>
          <ul className="grid grid-cols-1 border-t border-line sm:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
            {others.map((c) => (
              <li key={c.slug} className="border-b border-line sm:border-e sm:last:border-e-0">
                <Link href={`/c/${c.slug}`} className="group flex items-center justify-between py-6 sm:px-6">
                  <span className="display text-3xl">{c.name}</span>
                  <ArrowIcon className="size-5 transition-transform duration-500 group-hover:translate-x-1.5" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
