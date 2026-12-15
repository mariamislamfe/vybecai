import Link from "next/link";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { Empty, PageHead, StatusPill, TabLinks } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";
import { dateTime, egp, STATUS_LABEL } from "@/lib/format";

export const metadata = { title: "Orders" };
const PAGE = 30;

export default async function Orders({ searchParams }: PageProps<"/admin/orders">) {
  await requireOwner();
  const sp = await searchParams;
  const status = typeof sp.status === "string" && (schema.ORDER_STATUSES as readonly string[]).includes(sp.status) ? sp.status : "ALL";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const page = Math.max(1, Number(sp.page) || 1);

  const conds: (SQL | undefined)[] = [];
  if (status !== "ALL") conds.push(eq(schema.orders.status, status as (typeof schema.ORDER_STATUSES)[number]));
  if (q) {
    const t = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    conds.push(or(ilike(schema.orders.number, t), ilike(schema.orders.name, t), ilike(schema.orders.phone, t), ilike(schema.orders.email, t)));
  }
  const where = and(...conds);
  const [rows, [{ n }], counts] = await Promise.all([
    db.query.orders.findMany({ where, orderBy: desc(schema.orders.createdAt), limit: PAGE, offset: (page - 1) * PAGE, with: { items: { columns: { brandName: true, quantity: true } } } }),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.orders).where(where),
    db.select({ s: schema.orders.status, n: sql<number>`count(*)::int` }).from(schema.orders).groupBy(schema.orders.status),
  ]);
  const count = (s: string) => counts.find((c) => c.s === s)?.n ?? 0;
  const pages = Math.max(1, Math.ceil(n / PAGE));
  const qs = (o: Record<string, string | number>) => {
    const p = new URLSearchParams({ ...(status !== "ALL" ? { status } : {}), ...(q ? { q } : {}), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) });
    return `/admin/orders?${p}`;
  };

  return (
    <>
      <PageHead title="Orders" sub={`${n} order${n === 1 ? "" : "s"}`} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <TabLinks
          current={status}
          items={[
            { key: "ALL", href: `/admin/orders${q ? `?q=${encodeURIComponent(q)}` : ""}`, label: "All" },
            ...schema.ORDER_STATUSES.map((s) => ({ key: s, href: `/admin/orders?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`, label: `${STATUS_LABEL[s]} · ${count(s)}` })),
          ]}
        />
        <form className="ms-auto flex gap-2" role="search">
          {status !== "ALL" && <input type="hidden" name="status" value={status} />}
          <label className="sr-only" htmlFor="oq">Search orders</label>
          <input id="oq" name="q" defaultValue={q} placeholder="Order no., name, phone" className="field h-10 w-56 rounded-full py-0 text-sm" />
        </form>
      </div>

      {rows.length === 0 ? (
        <Empty>No orders match.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-line text-start text-xs text-muted">
              <tr>
                <th className="px-4 py-3 text-start font-medium">Order</th>
                <th className="px-4 py-3 text-start font-medium">Customer</th>
                <th className="px-4 py-3 text-start font-medium">Brands</th>
                <th className="px-4 py-3 text-start font-medium">Status</th>
                <th className="px-4 py-3 text-end font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-paper">
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${o.id}`} className="font-medium underline-offset-4 hover:underline" dir="ltr">{o.number}</Link>
                    <p className="text-xs text-muted">{dateTime(o.createdAt)}</p>
                  </td>
                  <td className="max-w-[220px] px-4 py-3">
                    <p className="truncate">{o.name}</p>
                    <p className="text-xs text-muted" dir="ltr">{o.phone}</p>
                  </td>
                  <td className="max-w-[240px] px-4 py-3 text-xs text-muted">
                    <p className="truncate">{[...new Set(o.items.map((i) => i.brandName))].join(", ")}</p>
                    <p>{o.items.reduce((s, i) => s + i.quantity, 0)} items</p>
                  </td>
                  <td className="px-4 py-3"><StatusPill status={o.status} label={STATUS_LABEL[o.status]} /></td>
                  <td className="px-4 py-3 text-end tabular-nums" dir="ltr">{egp(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav className="mt-5 flex items-center justify-center gap-3 text-sm" aria-label="Pages">
          {page > 1 && <Link className="btn btn-ghost min-h-10" href={qs({ page: page - 1 })}>Previous</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link className="btn btn-ghost min-h-10" href={qs({ page: page + 1 })}>Next</Link>}
        </nav>
      )}
    </>
  );
}
