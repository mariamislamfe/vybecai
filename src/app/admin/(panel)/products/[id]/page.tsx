import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import ProductForm from "@/components/admin/ProductForm";
import { PageHead } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Edit product" };
const toEgp = (p: number | null) => (p === null ? "" : String(p / 100));

export default async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireOwner();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [p, brands, categories] = await Promise.all([
    db.query.products.findFirst({
      where: eq(schema.products.id, id),
      with: { images: { orderBy: asc(schema.productImages.sortOrder) }, variants: { orderBy: asc(schema.variants.sortOrder) } },
    }),
    db.query.brands.findMany({ orderBy: asc(schema.brands.name), columns: { id: true, name: true }, with: { collections: { columns: { id: true, name: true }, orderBy: asc(schema.collections.sortOrder) } } }),
    db.query.categories.findMany({ orderBy: asc(schema.categories.sortOrder), columns: { id: true, name: true } }),
  ]);
  if (!p) notFound();
  const { created, saved } = await searchParams;

  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex min-h-11 items-center text-sm text-muted hover:text-ink">← Products</Link>
      <PageHead title={p.name} />
      {saved && !created && <p role="status" className="mb-4 rounded-xl bg-ok/10 p-3 text-sm text-ok">Saved.</p>}
      {created && <p role="status" className="mb-4 rounded-xl bg-ok/10 p-3 text-sm text-ok">Product created.</p>}
      <ProductForm
        key={p.updatedAt.toISOString()}
        slug={p.slug}
        brands={brands}
        categories={categories}
        initial={{
          id: p.id,
          name: p.name,
          description: p.description,
          brandId: p.brandId,
          categoryId: p.categoryId,
          price: toEgp(p.price),
          compareAt: toEgp(p.compareAt),
          optionName: p.optionName,
          option2Name: p.option2Name ?? "",
          collectionId: p.collectionId ?? "",
          sizeGuide: p.sizeGuide,
          active: p.active,
          featured: p.featured,
          images: p.images.map((i) => ({ url: i.url, width: i.width, height: i.height, optionValue: i.optionValue })),
          variants: p.variants.map((v) => ({ id: v.id, name: v.name, option2: v.option2 ?? "", price: toEgp(v.price), stock: String(v.stock) })),
        }}
      />
    </>
  );
}
