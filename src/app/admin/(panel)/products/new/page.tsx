import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import ProductForm from "@/components/admin/ProductForm";
import { PageHead } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "New product" };

export default async function NewProduct({ searchParams }: PageProps<"/admin/products/new">) {
  await requireOwner();
  const sp = await searchParams;
  const [brands, categories] = await Promise.all([
    db.query.brands.findMany({ orderBy: asc(schema.brands.name), columns: { id: true, name: true }, with: { collections: { columns: { id: true, name: true }, orderBy: asc(schema.collections.sortOrder) } } }),
    db.query.categories.findMany({ orderBy: asc(schema.categories.sortOrder), columns: { id: true, name: true } }),
  ]);
  const brandId = typeof sp.brand === "string" && brands.some((b) => b.id === sp.brand) ? sp.brand : "";
  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex min-h-11 items-center text-sm text-muted hover:text-ink">← Products</Link>
      <PageHead title="New product" sub="Pick the brand it belongs to — the brand is added to the category automatically." />
      <ProductForm
        brands={brands}
        categories={categories}
        initial={{ name: "", description: "", brandId, categoryId: "", price: "", compareAt: "", optionName: "Size", option2Name: "", sizeGuide: null, collectionId: "", active: true, featured: false, images: [], variants: [] }}
      />
    </>
  );
}
