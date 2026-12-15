import Image from "next/image";
import Link from "next/link";
import { and, asc, desc, eq, ilike, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { Empty, PageHead } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";
import { egp } from "@/lib/format";

export const metadata = { title: "Products" };

export default async function Products({ searchParams }: PageProps<"/admin/products">) {
  await requireOwner();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const brand = typeof sp.brand === "string" ? sp.brand : "";
  const cat = typeof sp.cat === "string" ? sp.cat : "";
  const conds: (SQL | undefined)[] = [];
  if (q) conds.push(ilike(schema.products.name, `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`));
  if (/^[0-9a-f-]{36}$/.test(brand)) conds.push(eq(schema.products.brandId, brand));
  if (/^[0-9a-f-]{36}$/.test(cat)) conds.push(eq(schema.products.categoryId, cat));

  const [rows, brands, cats] = await Promise.all([
    db.query.products.findMany({
      where: and(...conds),
      orderBy: desc(schema.products.updatedAt),
      limit: 300,
      with: {
        brand: { columns: { name: true, accent: true } },
        category: { columns: { name: true } },
        images: { orderBy: asc(schema.productImages.sortOrder), limit: 1 },
        variants: { columns: { stock: true, price: true } },
      },
    }),
    db.query.brands.findMany({ orderBy: asc(schema.brands.name), columns: { id: true, name: true } }),
    db.query.categories.findMany({ orderBy: asc(schema.categories.sortOrder), columns: { id: true, name: true } }),
  ]);

  return (
    <>
      <PageHead title="Products" sub={`${rows.length} shown`} action={<Link href="/admin/products/new" className="btn btn-solid">+ New product</Link>} />
      {sp.deleted && <p role="status" className="mb-4 rounded-xl bg-ok/10 p-3 text-sm text-ok">Product deleted.</p>}
      <form className="mb-5 flex flex-wrap gap-2" role="search">
        <label className="sr-only" htmlFor="pq">Search</label>
        <input id="pq" name="q" defaultValue={q} placeholder="Search products" className="field h-11 w-56 py-0" />
        <select name="brand" defaultValue={brand} className="field h-11 w-44 py-0" aria-label="Brand">
          <option value="">All brands</option>
          {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select name="cat" defaultValue={cat} className="field h-11 w-44 py-0" aria-label="Category">
          <option value="">All categories</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="btn btn-ghost min-h-11">Filter</button>
      </form>

      {rows.length === 0 ? (
        <Empty>{q || brand || cat ? "No products match." : <>No products yet. <Link href="/admin/products/new" className="underline">Add the first one</Link>.</>}</Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr>
                <th className="px-4 py-3 text-start font-medium">Product</th>
                <th className="px-4 py-3 text-start font-medium">Brand · Category</th>
                <th className="px-4 py-3 text-end font-medium">Price</th>
                <th className="px-4 py-3 text-end font-medium">Stock</th>
                <th className="px-4 py-3 text-start font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => {
                const stock = p.variants.reduce((s, v) => s + v.stock, 0);
                return (
                  <tr key={p.id} className="hover:bg-paper">
                    <td className="px-4 py-2">
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <span className="relative aspect-[4/5] w-10 shrink-0 overflow-hidden rounded-md bg-paper">
                          {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="40px" className="object-cover" />}
                        </span>
                        <span className="max-w-[280px] truncate font-medium underline-offset-4 hover:underline">{p.name}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-xs">
                      <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: p.brand.accent }} />{p.brand.name}</span>
                      <span className="text-muted"> · {p.category.name}</span>
                    </td>
                    <td className="px-4 py-2 text-end tabular-nums" dir="ltr">{egp(p.price)}</td>
                    <td className={`px-4 py-2 text-end tabular-nums ${stock === 0 ? "text-bad" : stock <= 5 ? "text-warn" : ""}`}>{stock === 0 ? "✕ 0" : stock}</td>
                    <td className="px-4 py-2 text-xs">{p.active ? (p.featured ? "● Visible · Featured" : "● Visible") : <span className="text-muted">○ Hidden</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
