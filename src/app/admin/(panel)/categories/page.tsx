import { asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import CategoryRows from "@/components/admin/CategoryRows";
import { PageHead } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Categories" };

export default async function Categories() {
  await requireOwner();
  const [cats, pc, bc] = await Promise.all([
    db.query.categories.findMany({ orderBy: asc(schema.categories.sortOrder) }),
    db.select({ id: schema.products.categoryId, n: sql<number>`count(*)::int` }).from(schema.products).groupBy(schema.products.categoryId),
    db.select({ id: schema.brandCategories.categoryId, n: sql<number>`count(*)::int` }).from(schema.brandCategories).groupBy(schema.brandCategories.categoryId),
  ]);
  const p = new Map(pc.map((r) => [r.id, r.n]));
  const b = new Map(bc.map((r) => [r.id, r.n]));
  return (
    <>
      <PageHead title="Categories" sub="The home page shows them in this order, each as a bag in its own colour. Customers pick a category, then a brand." />
      <CategoryRows cats={cats.map((c) => ({ id: c.id, name: c.name, tagline: c.tagline ?? "", color: c.color, active: c.active, slug: c.slug, products: p.get(c.id) ?? 0, brands: b.get(c.id) ?? 0 }))} />
    </>
  );
}
