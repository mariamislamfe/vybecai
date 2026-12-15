import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import BrandForm, { BrandAdmins } from "@/components/admin/BrandForm";
import BrandSections from "@/components/admin/BrandSections";
import { PageHead } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Edit brand" };

export default async function EditBrand({ params, searchParams }: PageProps<"/admin/brands/[id]">) {
  await requireOwner();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [b, categories, users, [{ products }], [{ orders }], sections] = await Promise.all([
    db.query.brands.findFirst({ where: eq(schema.brands.id, id), with: { brandCategories: true } }),
    db.query.categories.findMany({ orderBy: asc(schema.categories.sortOrder), columns: { id: true, name: true } }),
    db.query.users.findMany({ where: and(eq(schema.users.brandId, id), eq(schema.users.role, "BRAND_ADMIN")), columns: { id: true, name: true, email: true } }),
    db.select({ products: sql<number>`count(*)::int` }).from(schema.products).where(eq(schema.products.brandId, id)),
    db.select({ orders: sql<number>`count(distinct ${schema.orderItems.orderId})::int` }).from(schema.orderItems).where(eq(schema.orderItems.brandId, id)),
    db
      .select({ id: schema.collections.id, name: schema.collections.name, count: sql<number>`count(${schema.products.id})::int` })
      .from(schema.collections)
      .leftJoin(schema.products, eq(schema.products.collectionId, schema.collections.id))
      .where(eq(schema.collections.brandId, id))
      .groupBy(schema.collections.id, schema.collections.name, schema.collections.sortOrder)
      .orderBy(asc(schema.collections.sortOrder)),
  ]);
  if (!b) notFound();
  const { created, saved } = await searchParams;
  const asImg = (url: string | null) => (url ? { url, width: 1, height: 1 } : null);

  return (
    <>
      <Link href="/admin/brands" className="mb-4 inline-flex min-h-11 items-center text-sm text-muted hover:text-ink">← Brands</Link>
      <PageHead
        title={b.name}
        sub={`${products} products · ${orders} orders`}
        action={<Link href={`/admin/products/new?brand=${b.id}`} className="btn btn-ghost">+ Product for {b.name}</Link>}
      />
      {saved && !created && <p role="status" className="mb-4 rounded-xl bg-ok/10 p-3 text-sm text-ok">Saved.</p>}
      {created && <p role="status" className="mb-4 rounded-xl bg-ok/10 p-3 text-sm text-ok">Brand created. Add its products next.</p>}
      <BrandForm
        key={`${b.name}-${b.accent}-${b.logo}-${b.cover}-${b.active}-${b.commissionBps}`}
        slug={b.slug}
        categories={categories}
        stats={{ products, orders }}
        initial={{
          id: b.id,
          name: b.name,
          description: b.description,
          accent: b.accent,
          commissionPct: String(b.commissionBps / 100),
          active: b.active,
          logo: asImg(b.logo),
          cover: asImg(b.cover),
          categoryIds: b.brandCategories.map((x) => x.categoryId),
        }}
      />
      <div className="mt-4 max-w-4xl">
        <BrandSections key={sections.map((s) => `${s.id}${s.name}`).join()} brandId={b.id} initial={sections} />
      </div>
      <div className="mt-4 max-w-4xl">
        <BrandAdmins brandId={b.id} users={users} />
      </div>
    </>
  );
}
