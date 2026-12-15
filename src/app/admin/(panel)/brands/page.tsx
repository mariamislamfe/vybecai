import Image from "next/image";
import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Empty, PageHead } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";
import { egp } from "@/lib/format";

export const metadata = { title: "Brands" };

export default async function Brands({ searchParams }: PageProps<"/admin/brands">) {
  await requireOwner();
  const sp = await searchParams;
  const [brands, productCounts, sales] = await Promise.all([
    db.query.brands.findMany({ orderBy: asc(schema.brands.name), with: { brandCategories: { with: { category: { columns: { name: true } } } } } }),
    db.select({ id: schema.products.brandId, n: sql<number>`count(*)::int` }).from(schema.products).groupBy(schema.products.brandId),
    db
      .select({ id: schema.orderItems.brandId, revenue: sql<number>`sum(${schema.orderItems.lineTotal})::int`, commission: sql<number>`sum(${schema.orderItems.commission})::int` })
      .from(schema.orderItems)
      .innerJoin(schema.orders, sql`${schema.orders.id} = ${schema.orderItems.orderId} and ${schema.orders.status} <> 'CANCELLED'`)
      .groupBy(schema.orderItems.brandId),
  ]);
  const pc = new Map(productCounts.map((r) => [r.id, r.n]));
  const sc = new Map(sales.map((r) => [r.id, r]));

  return (
    <>
      <PageHead title="Brands" sub={`${brands.length} brand${brands.length === 1 ? "" : "s"} · all-time sales`} action={<Link href="/admin/brands/new" className="btn btn-solid">+ Add brand</Link>} />
      {sp.deleted && <p role="status" className="mb-4 rounded-xl bg-ok/10 p-3 text-sm text-ok">Brand removed.</p>}
      {brands.length === 0 ? (
        <Empty>No brands yet. <Link href="/admin/brands/new" className="underline">Add the first brand</Link>.</Empty>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {brands.map((b) => (
            <li key={b.id}>
              <Link href={`/admin/brands/${b.id}`} className="flex h-full gap-4 rounded-2xl border border-line bg-white p-4 hover:border-ink/40">
                <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-white" style={{ borderColor: b.accent }}>
                  {b.logo && <Image src={b.logo} alt="" fill sizes="80px" className="object-contain p-1.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-semibold">
                    <span className="truncate">{b.name}</span>
                    {!b.active && <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-medium text-muted">○ Hidden</span>}
                  </p>
                  <p className="truncate text-xs text-muted">{b.brandCategories.map((x) => x.category.name).join(", ") || "No categories"}</p>
                  <p className="mt-2 text-xs">
                    <span dir="ltr">{egp(sc.get(b.id)?.revenue ?? 0)}</span> sales · {pc.get(b.id) ?? 0} products · {b.commissionBps / 100}% commission
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
