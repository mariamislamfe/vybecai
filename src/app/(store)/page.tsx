import Image from "next/image";
import Link from "next/link";
import Hero from "@/components/store/Hero";
import BagShelf from "@/components/store/BagShelf";
import { Spark } from "@/components/store/Icons";
import { getActiveBrands, getHomeCategories } from "@/lib/catalog";
import { getUpcomingLaunch } from "@/lib/settings";


export default async function Home() {
  const [categories, brands, countdown] = await Promise.all([getHomeCategories(), getActiveBrands(), getUpcomingLaunch()]);
  const names = categories.map((c) => c.name.toLowerCase());
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : (names[0] ?? "");

  return (
    <>
      <Hero countdown={countdown} />

      {/* the categories: one VYBECAI bag each, with its brands inside */}
      {/* heading and bags share one screen: no scrolling past the words to find the bags */}
      <section
        id="categories"
        className="wrap grid grid-cols-1 content-center gap-7 pt-10 pb-4 md:min-h-[calc(100svh-88px)] md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-center md:gap-10 md:py-10"
        aria-labelledby="cat-title"
      >
        <div>
          <p className="eyebrow flex items-center gap-2 text-muted"><Spark className="size-2.5 text-pink-deep" /> Shop by category</p>
          <h2 id="cat-title" className="display mt-3 text-[30px] [overflow-wrap:normal] md:mt-5 md:text-[clamp(30px,4vw,64px)]">Pick a category.<br />Every brand inside.</h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted md:mt-6">
            Each bag is a category.{" "}
            <span className="hidden md:inline">Hover one to see the brands inside, then pick a brand, or open the bag to see them all. </span>
            <span className="md:hidden">Tap a brand, or the bag to see them all. </span>
            One checkout for everything.
          </p>
        </div>

        {categories.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line p-12 text-center">
            <p className="display text-3xl">The first brands are on their way.</p>
            <p className="mt-2 text-sm text-muted">Check back soon.</p>
          </div>
        ) : (
          <BagShelf items={categories.map((c) => ({ slug: c.slug, name: c.name, color: c.color, brands: c.brands.map((b) => ({ slug: b.slug, name: b.name, logo: b.logo })) }))} />
        )}
      </section>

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
    </>
  );
}
