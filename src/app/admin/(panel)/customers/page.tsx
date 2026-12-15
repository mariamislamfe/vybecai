import { desc, ilike, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Empty, PageHead } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";
import { egp, shortDate } from "@/lib/format";

export const metadata = { title: "Customers" };

/* Everyone who ordered, grouped by phone number (guests included), plus registered accounts. */
export default async function Customers({ searchParams }: PageProps<"/admin/customers">) {
  await requireOwner();
  const q = (await searchParams).q;
  const term = typeof q === "string" ? q.trim().slice(0, 60) : "";
  const like = term ? `%${term.replace(/[%_\\]/g, (m) => `\\${m}`)}%` : null;
  const rows = await db
    .select({
      phone: schema.orders.phone,
      name: sql<string>`(array_agg(${schema.orders.name} order by ${schema.orders.createdAt} desc))[1]`,
      email: sql<string | null>`(array_agg(${schema.orders.email} order by ${schema.orders.createdAt} desc))[1]`,
      city: sql<string>`(array_agg(${schema.orders.city} || ', ' || ${schema.orders.governorate} order by ${schema.orders.createdAt} desc))[1]`,
      orders: sql<number>`count(*)::int`,
      spent: sql<number>`coalesce(sum(${schema.orders.total}) filter (where ${schema.orders.status} <> 'CANCELLED'),0)::int`,
      last: sql<Date>`max(${schema.orders.createdAt})`,
      account: sql<boolean>`bool_or(${schema.orders.customerId} is not null)`,
    })
    .from(schema.orders)
    .where(like ? or(ilike(schema.orders.name, like), ilike(schema.orders.phone, like), ilike(schema.orders.email, like)) : undefined)
    .groupBy(schema.orders.phone)
    .orderBy(desc(sql`max(${schema.orders.createdAt})`))
    .limit(300);
  const [{ accounts }] = await db.select({ accounts: sql<number>`count(*)::int` }).from(schema.customers);

  return (
    <>
      <PageHead title="Customers" sub={`${rows.length} buyers shown · ${accounts} registered accounts`} />
      <form className="mb-5" role="search">
        <label className="sr-only" htmlFor="cq">Search</label>
        <input id="cq" name="q" defaultValue={term} placeholder="Name, phone or email" className="field h-11 w-64 py-0" />
      </form>
      {rows.length === 0 ? (
        <Empty>No customers yet.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr>
                <th className="px-4 py-3 text-start font-medium">Customer</th>
                <th className="px-4 py-3 text-start font-medium">Area</th>
                <th className="px-4 py-3 text-end font-medium">Orders</th>
                <th className="px-4 py-3 text-end font-medium">Spent</th>
                <th className="px-4 py-3 text-end font-medium">Last order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.phone}>
                  <td className="max-w-[260px] px-4 py-2.5">
                    <p className="truncate font-medium">{r.name} {r.account && <span className="ms-1 rounded-full bg-paper px-2 py-0.5 text-[10px] text-muted">Account</span>}</p>
                    <p className="truncate text-xs text-muted" dir="ltr">{r.phone}{r.email ? ` · ${r.email}` : ""}</p>
                  </td>
                  <td className="max-w-[200px] truncate px-4 py-2.5 text-xs text-muted">{r.city}</td>
                  <td className="px-4 py-2.5 text-end tabular-nums">{r.orders}</td>
                  <td className="px-4 py-2.5 text-end tabular-nums" dir="ltr">{egp(r.spent)}</td>
                  <td className="px-4 py-2.5 text-end text-xs text-muted">{shortDate(r.last)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
