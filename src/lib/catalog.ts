import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const { products, brands, categories, brandCategories, productImages, variants, collections } = schema;

export type ProductCard = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAt: number | null;
  image: { url: string; width: number; height: number } | null;
  brand: { name: string; slug: string; accent: string };
  inStock: boolean;
  fromPrice: boolean;
};

/* One query shape for every product grid on the storefront. */
async function cards(where: ReturnType<typeof and>, opts: { limit?: number; order?: "new" | "featured" } = {}): Promise<ProductCard[]> {
  const rows = await db.query.products.findMany({
    where,
    with: {
      brand: { columns: { name: true, slug: true, accent: true, active: true } },
      images: { orderBy: asc(productImages.sortOrder), limit: 1 },
      variants: { columns: { price: true, stock: true } },
    },
    orderBy: opts.order === "featured" ? [desc(products.featured), desc(products.createdAt)] : desc(products.createdAt),
    limit: opts.limit,
  });
  const list = rows
    .filter((p) => p.brand.active)
    .map((p) => {
      const prices = p.variants.map((v) => v.price ?? p.price);
      const min = prices.length ? Math.min(...prices) : p.price;
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        price: min,
        compareAt: p.compareAt,
        image: p.images[0] ? { url: p.images[0].url, width: p.images[0].width, height: p.images[0].height } : null,
        brand: { name: p.brand.name, slug: p.brand.slug, accent: p.brand.accent },
        inStock: p.variants.some((v) => v.stock > 0),
        fromPrice: new Set(prices).size > 1,
      };
    });
  // what can be bought comes first; sold-out items keep their order at the end
  return [...list.filter((p) => p.inStock), ...list.filter((p) => !p.inStock)];
}

export type NavBrand = { slug: string; name: string; logo: string | null; accent: string; sections: { slug: string; name: string }[] };
export type NavCategory = { slug: string; name: string; brands: NavBrand[] };

/**
 * Categories that have at least one visible brand with something to sell, each with
 * those brands. Empty categories stay hidden from shoppers until a brand joins.
 * Cached per request: the layout and the page both ask for it.
 */
export const getNavCategories = cache(async (): Promise<NavCategory[]> => {
  const rows = await db
    .selectDistinct({
      cSlug: categories.slug, cName: categories.name, sort: categories.sortOrder,
      bSlug: brands.slug, bName: brands.name, logo: brands.logo, accent: brands.accent,
    })
    .from(categories)
    .innerJoin(products, and(eq(products.categoryId, categories.id), eq(products.active, true)))
    .innerJoin(brands, and(eq(brands.id, products.brandId), eq(brands.active, true)))
    .where(eq(categories.active, true))
    .orderBy(asc(categories.sortOrder), asc(brands.name));
  const out: NavCategory[] = [];
  for (const r of rows) {
    let c = out.at(-1);
    if (c?.slug !== r.cSlug) out.push((c = { slug: r.cSlug, name: r.cName, brands: [] }));
    c.brands.push({ slug: r.bSlug, name: r.bName, logo: r.logo, accent: r.accent, sections: [] });
  }
  // each brand's sections that have something in that category
  const secs = await db
    .selectDistinct({ cSlug: categories.slug, bSlug: brands.slug, slug: collections.slug, name: collections.name, sort: collections.sortOrder })
    .from(products)
    .innerJoin(collections, eq(collections.id, products.collectionId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .innerJoin(brands, and(eq(brands.id, products.brandId), eq(brands.active, true)))
    .where(eq(products.active, true))
    .orderBy(asc(collections.sortOrder));
  for (const s of secs) out.find((c) => c.slug === s.cSlug)?.brands.find((b) => b.slug === s.bSlug)?.sections.push({ slug: s.slug, name: s.name });
  return out;
});

export async function getHomeCategories() {
  const nav = await getNavCategories();
  if (!nav.length) return [];
  const cats = await db.query.categories.findMany({ where: inArray(categories.slug, nav.map((c) => c.slug)) });
  return Promise.all(
    nav.map(async (n) => {
      const c = cats.find((x) => x.slug === n.slug)!;
      // the category's own picture, else the first photo of its lead product
      const [lead] = c.image ? [] : await cards(and(eq(products.categoryId, c.id), eq(products.active, true)), { limit: 1, order: "featured" });
      return { id: c.id, slug: c.slug, name: c.name, tagline: c.tagline, image: c.image ?? lead?.image?.url ?? null, brands: n.brands };
    }),
  );
}

export type RackGroup = { slug: string; name: string; brands: string[]; items: ProductCard[] };

/** The home-page rack: each category's divider followed by a few of its pieces
 *  (in stock and with a photo), mixed across that category's brands. */
export async function getRackGroups(perCategory = 7): Promise<RackGroup[]> {
  const nav = await getNavCategories();
  if (!nav.length) return [];
  const cats = await db.query.categories.findMany({ where: inArray(categories.slug, nav.map((c) => c.slug)), columns: { id: true, slug: true } });
  const groups = await Promise.all(
    nav.map(async (n) => {
      const id = cats.find((c) => c.slug === n.slug)!.id;
      const all = (await cards(and(eq(products.categoryId, id), eq(products.active, true)), { limit: 40, order: "featured" }))
        .filter((p) => p.image && p.inStock);
      // take turns between brands so one label doesn't fill the rail
      const byBrand = new Map<string, ProductCard[]>();
      for (const p of all) byBrand.set(p.brand.slug, [...(byBrand.get(p.brand.slug) ?? []), p]);
      const items: ProductCard[] = [];
      for (let i = 0; items.length < perCategory && [...byBrand.values()].some((l) => l[i]); i++)
        for (const l of byBrand.values()) if (l[i] && items.length < perCategory) items.push(l[i]);
      return { slug: n.slug, name: n.name, brands: n.brands.map((b) => b.name), items };
    }),
  );
  return groups.filter((g) => g.items.length);
}

export async function getCategoryWithBrands(slug: string) {
  const cat = await db.query.categories.findFirst({ where: and(eq(categories.slug, slug), eq(categories.active, true)) });
  if (!cat) return null;
  const links = await db.query.brandCategories.findMany({
    where: eq(brandCategories.categoryId, cat.id),
    with: { brand: true },
  });
  const list = links.map((l) => l.brand).filter((b) => b.active).sort((a, b) => a.name.localeCompare(b.name));
  const counts = list.length
    ? await db
        .select({ brandId: products.brandId, n: sql<number>`count(*)::int` })
        .from(products)
        .where(and(eq(products.categoryId, cat.id), eq(products.active, true), inArray(products.brandId, list.map((b) => b.id))))
        .groupBy(products.brandId)
    : [];
  const byBrand = new Map(counts.map((c) => [c.brandId, c.n]));
  // a brand with nothing to sell here is a dead end for shoppers: hide it until it has products
  return {
    category: cat,
    brands: list.map((b) => ({ ...b, productCount: byBrand.get(b.id) ?? 0 })).filter((b) => b.productCount > 0),
  };
}

export async function getBrand(slug: string) {
  const brand = await db.query.brands.findFirst({
    where: and(eq(brands.slug, slug), eq(brands.active, true)),
    with: { brandCategories: { with: { category: true } } },
  });
  if (!brand) return null;
  return {
    ...brand,
    categories: brand.brandCategories.map((bc) => bc.category).filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

export async function getBrandProducts(brandId: string, categoryId?: string, collectionId?: string) {
  return cards(
    and(
      eq(products.brandId, brandId),
      eq(products.active, true),
      categoryId ? eq(products.categoryId, categoryId) : undefined,
      collectionId ? eq(products.collectionId, collectionId) : undefined,
    ),
    { order: "featured" },
  );
}

/* A brand's own sections that have something to show (in the chosen category). */
export async function getBrandSections(brandId: string, categoryId?: string) {
  return db
    .select({ id: collections.id, slug: collections.slug, name: collections.name, n: sql<number>`count(${products.id})::int` })
    .from(collections)
    .innerJoin(
      products,
      and(eq(products.collectionId, collections.id), eq(products.active, true), categoryId ? eq(products.categoryId, categoryId) : undefined),
    )
    .where(eq(collections.brandId, brandId))
    .groupBy(collections.id, collections.slug, collections.name, collections.sortOrder)
    .orderBy(asc(collections.sortOrder), asc(collections.name));
}

export async function getProduct(slug: string) {
  const p = await db.query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.active, true)),
    with: {
      brand: true,
      category: true,
      images: { orderBy: asc(productImages.sortOrder) },
      variants: { orderBy: asc(variants.sortOrder) },
    },
  });
  if (!p || !p.brand.active) return null;
  return p;
}

export async function getMoreFromBrand(brandId: string, excludeId: string) {
  const list = await cards(and(eq(products.brandId, brandId), eq(products.active, true)), { limit: 5 });
  return list.filter((p) => p.id !== excludeId).slice(0, 4);
}

export async function searchCatalog(q: string) {
  const term = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
  const matchBrands = await db.query.brands.findMany({
    where: and(eq(brands.active, true), ilike(brands.name, term)),
    limit: 6,
  });
  const brandIds = matchBrands.map((b) => b.id);
  const items = await cards(
    and(
      eq(products.active, true),
      or(ilike(products.name, term), ilike(products.description, term), brandIds.length ? inArray(products.brandId, brandIds) : undefined),
    ),
    { limit: 48 },
  );
  // each brand keeps its own shelf: results are grouped by brand, never mixed
  const groups = new Map<string, { brand: ProductCard["brand"]; items: ProductCard[] }>();
  for (const p of items) {
    const g = groups.get(p.brand.slug) ?? { brand: p.brand, items: [] };
    g.items.push(p);
    groups.set(p.brand.slug, g);
  }
  return { brands: matchBrands, groups: [...groups.values()], total: items.length };
}

export async function getActiveBrands() {
  // visible brands with at least one visible product
  return db
    .selectDistinct({ id: brands.id, slug: brands.slug, name: brands.name, logo: brands.logo, accent: brands.accent })
    .from(brands)
    .innerJoin(products, and(eq(products.brandId, brands.id), eq(products.active, true)))
    .where(eq(brands.active, true))
    .orderBy(asc(brands.name));
}
