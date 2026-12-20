import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getActiveBrands, getNavCategories } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";

// refreshed hourly, so new products reach Google without a redeploy
export const revalidate = 3600;

/* Every page a shopper can land on from Google: home, categories, brands, products, FAQ. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [cats, brands, products] = await Promise.all([
    getNavCategories(),
    getActiveBrands(),
    db
      .select({ slug: schema.products.slug, updatedAt: schema.products.updatedAt })
      .from(schema.products)
      .innerJoin(schema.brands, and(eq(schema.brands.id, schema.products.brandId), eq(schema.brands.active, true)))
      .where(eq(schema.products.active, true)),
  ]);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    ...cats.map((c) => ({ url: `${base}/c/${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...brands.map((b) => ({ url: `${base}/b/${b.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${base}/p/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.6 })),
    { url: `${base}/faq`, changeFrequency: "monthly", priority: 0.3 },
  ];
}
