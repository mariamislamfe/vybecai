import Image from "next/image";
import Link from "next/link";
import Hero from "@/components/store/Hero";
import BagShelf from "@/components/store/BagShelf";
import ZipShelf from "@/components/store/ZipShelf";
import { Spark } from "@/components/store/Icons";
import { getActiveBrands, getHomeCategories } from "@/lib/catalog";
import { getUpcomingLaunch } from "@/lib/settings";


export default async function Home() {
  const [categories, brands, countdown] = await Promise.all([getHomeCategories(), getActiveBrands(), getUpcomingLaunch()]);

  const bagItems = categories.map((c) => ({ slug: c.slug, name: c.name, color: c.color, brands: c.brands.map((b) => ({ slug: b.slug, name: b.name, logo: b.logo })) }));

  return (
    <>
      <Hero countdown={countdown} />

      {/* the brands, logos only, straight after the hero */}
      {brands.length > 0 && (
        <section id="brands" className="scroll-mt-20" aria-labelledby="brands-title">
          <h2 id="brands-title" className="sr-only">The brands</h2>
          <div className="group relative overflow-hidden border-y border-line py-8 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
            <ul className="flex w-max animate-[marquee_40s_linear_infinite] items-center gap-16 pe-16 md:gap-24 md:pe-24 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
              {[...brands, ...brands].map((b, i) => (
                <li key={`${b.id}-${i}`} aria-hidden={i >= brands.length}>
                  <Link
                    href={`/b/${b.slug}`}
                    tabIndex={i >= brands.length ? -1 : 0}
                    aria-label={b.name}
                    title={b.name}
                    className="flex h-16 items-center opacity-75 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0"
                  >
                    {b.logo ? (
                      <Image src={b.logo} alt="" width={144} height={64} className="h-14 w-36 object-contain" />
                    ) : (
                      // no logo uploaded yet: the name stands in, so the brand isn't invisible
                      <span className="text-lg font-semibold whitespace-nowrap" style={{ fontStretch: "112%" }}>{b.name}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* the heading, then the bags right under it: as more categories are added, the bags get smaller to share the row */}
      <section id="categories" className="wrap pt-14 md:pt-20" aria-labelledby="cat-title">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <div>
            <p className="eyebrow flex items-center gap-2 text-muted"><Spark className="size-2.5 text-pink-deep" /> Shop by category</p>
            <h2 id="cat-title" className="display mt-3 text-[clamp(30px,5vw,72px)] [overflow-wrap:normal] md:mt-4">Pick a category.<br />Every brand inside.</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            Each bag is a category.{" "}
            <span className="hidden md:inline">Hover one to see the brands inside, then pick a brand, or open the bag to see them all. </span>
            <span className="md:hidden">Tap a bag to see the brands inside, tap again to open it. </span>
            One checkout for everything.
          </p>
        </div>

        {categories.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line p-12 text-center">
            <p className="display text-3xl">The first brands are on their way.</p>
            <p className="mt-2 text-sm text-muted">Check back soon.</p>
          </div>
        ) : (
          <BagShelf items={bagItems} />
        )}
      </section>

      {/* two zip-bag versions of the categories, under the paper bags, to compare before choosing one */}
      {categories.length > 0 && (
        <>
          <section className="wrap pt-24 md:pt-32" aria-labelledby="zip-title">
            <p className="eyebrow flex items-center gap-2 text-muted"><Spark className="size-2.5 text-pink-deep" /> Option 2 · Duffel bags</p>
            <h2 id="zip-title" className="display mt-3 text-[clamp(28px,4vw,56px)] [overflow-wrap:normal]">Unzip a category.</h2>
            <div className="mt-6"><ZipShelf items={bagItems} variant="duffel" /></div>
          </section>
          <section className="wrap pt-24 md:pt-32" aria-labelledby="env-title">
            <p className="eyebrow flex items-center gap-2 text-muted"><Spark className="size-2.5 text-pink-deep" /> Option 3 · Envelopes</p>
            <h2 id="env-title" className="display mt-3 text-[clamp(28px,4vw,56px)] [overflow-wrap:normal]">Open an envelope.</h2>
            <div className="mt-6"><ZipShelf items={bagItems} variant="envelope" /></div>
          </section>
        </>
      )}
    </>
  );
}
