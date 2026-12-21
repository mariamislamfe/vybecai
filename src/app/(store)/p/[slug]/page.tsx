import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToBag from "@/components/store/AddToBag";
import WishButton from "@/components/store/WishButton";
import Gallery from "@/components/store/Gallery";
import { OptionProvider } from "@/components/store/ProductOptions";
import { ProductGrid } from "@/components/store/ProductCard";
import { getMoreFromBrand, getProduct } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Not found" };
  return {
    title: `${p.name} — ${p.brand.name}`,
    description: p.description?.slice(0, 160) || `${p.name} by ${p.brand.name} on VYBECAI.`,
    openGraph: p.images[0] ? { images: [{ url: p.images[0].url, width: p.images[0].width, height: p.images[0].height }] } : undefined,
  };
}

export default async function ProductPage({ params }: PageProps<"/p/[slug]">) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();
  const more = await getMoreFromBrand(p.brandId, p.id);
  const variants = p.variants.map((v) => ({ id: v.id, name: v.name, option2: v.option2, price: v.price ?? p.price, stock: v.stock }));
  // one photo per first-option value (e.g. each colour), for the picker and the bag
  const optionPhotos: Record<string, string> = {};
  for (const im of p.images) if (im.optionValue && !optionPhotos[im.optionValue]) optionPhotos[im.optionValue] = im.url;
  // before anything is chosen the gallery shows the first option that's in stock and has photos
  // lead with an option's own photos only when most options have them (a colour per photo set);
  // when just one size has a photo (e.g. a 10 ml sample vial), the main bottle shots lead
  const names = [...new Set(p.variants.map((v) => v.name))];
  const mostHavePhotos = names.filter((n) => optionPhotos[n]).length * 2 >= names.length;
  const preview = !mostHavePhotos ? null : (p.variants.find((v) => v.stock > 0 && optionPhotos[v.name])?.name ?? p.variants.find((v) => optionPhotos[v.name])?.name ?? null);
  const images = p.images.map((i) => ({ id: i.id, url: i.url, width: i.width, height: i.height, optionValue: i.optionValue }));

  return (
    <div className="pt-[68px]">
      <nav aria-label="Breadcrumb" className="wrap pt-6">
        <ol className="eyebrow flex flex-wrap items-center gap-2 text-[10px] text-muted">
          <li><Link href={`/c/${p.category.slug}`} className="inline-flex min-h-11 items-center hover:text-ink">{p.category.name}</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href={`/b/${p.brand.slug}?c=${p.category.slug}`} className="inline-flex min-h-11 items-center hover:text-ink">{p.brand.name}</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="max-w-[40ch] truncate text-ink">{p.name}</li>
        </ol>
      </nav>

      <OptionProvider preview={preview}>
      <div className="wrap grid grid-cols-1 gap-10 pt-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <Gallery images={images} alt={p.name} />

        <div className="lg:sticky lg:top-24 lg:self-start">
          <Link href={`/b/${p.brand.slug}?c=${p.category.slug}`} className="eyebrow inline-flex min-h-11 items-center gap-2 hover:underline">
            <span className="size-2.5 rounded-full" style={{ background: p.brand.accent }} />
            {p.brand.name}
          </Link>
          <div className="mt-2 flex items-start justify-between gap-4">
            <h1 className="min-w-0 text-[clamp(30px,3.6vw,48px)] leading-[1.02] font-semibold tracking-[-0.015em] break-words" style={{ fontStretch: "110%" }}>
              {p.name}
            </h1>
            <WishButton id={p.id} name={p.name} variant="page" />
          </div>
          <div className="mt-6">
            <AddToBag
              product={{ id: p.id, slug: p.slug, name: p.name }}
              variants={variants}
              optionName={p.optionName}
              option2Name={p.option2Name}
              sizeGuide={p.sizeGuide}
              optionPhotos={optionPhotos}
              brand={{ name: p.brand.name, accent: p.brand.accent }}
              image={p.images[0]?.url ?? null}
              compareAt={p.compareAt}
            />
          </div>

          <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
            <div className="flex justify-between gap-4 py-4"><dt className="text-muted">Delivery</dt><dd className="text-end">2–5 days across Egypt</dd></div>
            <div className="flex justify-between gap-4 py-4"><dt className="text-muted">Payment</dt><dd className="text-end">Cash on delivery</dd></div>
            <div className="flex justify-between gap-4 py-4"><dt className="text-muted">Sold by</dt><dd className="text-end">{p.brand.name}, via VYBECAI</dd></div>
          </dl>

          {p.description && (
            <div className="mt-8">
              <h2 className="label mb-3">Details</h2>
              <p className="text-sm leading-relaxed whitespace-pre-line text-ink/80">{p.description}</p>
            </div>
          )}
        </div>
      </div>
      </OptionProvider>

      {more.length > 0 && (
        <section className="wrap pt-24" aria-labelledby="more-h">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 id="more-h" className="display text-[clamp(28px,3.6vw,48px)]">More from {p.brand.name}</h2>
            <Link href={`/b/${p.brand.slug}`} className="link-underline eyebrow">View all</Link>
          </div>
          <ProductGrid items={more} showBrand={false} />
        </section>
      )}
    </div>
  );
}
