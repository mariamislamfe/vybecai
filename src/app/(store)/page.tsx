import Image from "next/image";
import Link from "next/link";
import CategoryIndex from "@/components/store/CategoryIndex";
import Hero from "@/components/store/Hero";
import Rack from "@/components/store/Rack";
import BagShelf from "@/components/store/BagShelf";
import { Spark } from "@/components/store/Icons";
import { getActiveBrands, getHomeCategories } from "@/lib/catalog";
import { getUpcomingLaunch } from "@/lib/settings";

const COUNT = ["", "One", "Two", "Three", "Four", "Five", "Six"];

export default async function Home() {
  const [categories, brands, countdown] = await Promise.all([getHomeCategories(), getActiveBrands(), getUpcomingLaunch()]);
  const names = categories.map((c) => c.name.toLowerCase());
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : (names[0] ?? "");

  return (
    <>
      <Hero countdown={countdown} />

      {/* the categories */}
      <section id="categories" className="wrap scroll-mt-20 pt-20 md:pt-28" aria-labelledby="cat-title">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6 md:mb-16">
          <div>
            <p className="eyebrow flex items-center gap-2 text-muted"><Spark className="size-2.5 text-pink-deep" /> Shop by category</p>
            <h2 id="cat-title" className="display mt-4 text-[clamp(32px,6vw,84px)]">
              {COUNT[categories.length] ?? "Every"} world{categories.length === 1 ? "" : "s"}.<br />One bag.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            Pick a category, choose a brand inside it, then come back for more. Everything lands in the same bag and checks out together.
          </p>
        </div>

        {categories.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line p-12 text-center">
            <p className="display text-3xl">The first brands are on their way.</p>
            <p className="mt-2 text-sm text-muted">Check back soon.</p>
          </div>
        ) : (
          <CategoryIndex items={categories.map((c) => ({ slug: c.slug, name: c.name, tagline: c.tagline, image: c.image, brands: c.brands.map((b) => ({ name: b.name, logo: b.logo })) }))} />
        )}
      </section>

      {/* the same categories, each on a hanger on the rail */}
      {categories.length > 0 && (
        <section className="pt-24 md:pt-32" aria-labelledby="rack-title">
          <div className="wrap mb-8 flex flex-wrap items-end justify-between gap-6 md:mb-10">
            <div>
              <p className="eyebrow flex items-center gap-2 text-muted"><Spark className="size-2.5 text-pink-deep" /> On the rack</p>
              <h2 id="rack-title" className="display mt-4 text-[clamp(30px,5vw,68px)]">Every world,<br />on one rail.</h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              <span className="hidden md:inline">Brush the hangers with your mouse,</span>
              <span className="md:hidden">Swipe along the rail,</span> then tap a category to see its brands.
            </p>
          </div>
          <Rack items={categories.map((c) => ({ slug: c.slug, name: c.name, tagline: c.tagline, brands: c.brands.map((b) => ({ name: b.name })) }))} />
        </section>
      )}

      {/* the same categories again, as VYBECAI shopping bags with their brands inside */}
      {categories.length > 0 && (
        <section className="wrap pt-24 md:pt-32" aria-labelledby="bags-title">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow flex items-center gap-2 text-muted"><Spark className="size-2.5 text-pink-deep" /> Shop by category</p>
              <h2 id="bags-title" className="display mt-4 text-[clamp(30px,5vw,68px)]">Pick a category.<br />Every brand inside.</h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              Each bag is a category.{" "}
              <span className="hidden md:inline">Hover one to see the brands inside, then pick a brand, or open the bag to see them all.</span>
              <span className="md:hidden">Its brands come up as you scroll: tap a brand, or tap the bag to see them all.</span>
            </p>
          </div>
          <BagShelf items={categories.map((c) => ({ slug: c.slug, name: c.name, brands: c.brands.map((b) => ({ slug: b.slug, name: b.name, logo: b.logo })) }))} />
        </section>
      )}

      {/* How it works */}
      <section className="wrap pt-24 md:pt-32" aria-labelledby="how-title">
        <h2 id="how-title" className="eyebrow mb-10 text-muted">How VYBECAI works</h2>
        <ol className="grid grid-cols-1 gap-10 border-t border-line pt-10 md:grid-cols-3 md:gap-8">
          {[
            ["Pick a category", list ? `${list[0].toUpperCase()}${list.slice(1)}.` : "Choose where to start."],
            ["Choose your brands", "See every local brand in that category, each in its own style."],
            ["One bag, one checkout", "Mix brands freely. Pay cash on delivery — no account needed."],
          ].map(([t, d], i) => (
            <li key={t}>
              <span className="font-display text-5xl text-pink">{i + 1}</span>
              <h3 className="mt-4 text-lg font-semibold">{t}</h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Brands */}
      {brands.length > 0 && (
        <section className="pt-24 md:pt-32" aria-labelledby="brands-title">
          <div className="wrap mb-8 flex items-end justify-between">
            <h2 id="brands-title" className="eyebrow text-muted">The brands</h2>
            <p className="eyebrow text-muted">{brands.length} local labels</p>
          </div>
          <div className="group relative overflow-hidden border-y border-line py-8 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
            <ul className="flex w-max animate-[marquee_40s_linear_infinite] gap-14 pe-14 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
              {[...brands, ...brands].map((b, i) => (
                <li key={`${b.id}-${i}`} aria-hidden={i >= brands.length}>
                  <Link href={`/b/${b.slug}`} tabIndex={i >= brands.length ? -1 : 0} className="flex items-center gap-4 opacity-80 transition-opacity hover:opacity-100">
                    {b.logo && <Image src={b.logo} alt="" width={80} height={48} className="h-12 w-20 object-contain" />}
                    <span className="text-lg font-semibold whitespace-nowrap" style={{ fontStretch: "112%" }}>{b.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
