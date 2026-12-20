import { desc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import CouponForm, { CouponRowActions } from "@/components/admin/CouponForm";
import { Card, Empty, PageHead } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";
import { couponLabel } from "@/lib/coupons";
import { egp } from "@/lib/format";

export const metadata = { title: "Discount codes" };

const when = (d: Date) => d.toLocaleString("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

function status(c: typeof schema.coupons.$inferSelect, now: Date): { label: string; tone: string } {
  if (!c.active) return { label: "Paused", tone: "bg-paper text-muted" };
  if (c.endsAt && now > c.endsAt) return { label: "Expired", tone: "bg-paper text-muted" };
  if (c.maxUses != null && c.usedCount >= c.maxUses) return { label: "Used up", tone: "bg-paper text-muted" };
  if (c.startsAt && now < c.startsAt) return { label: "Scheduled", tone: "bg-warn/15 text-ink" };
  return { label: "Live", tone: "bg-ok/15 text-ok" };
}

export default async function Coupons() {
  await requireOwner();
  const [codes, given] = await Promise.all([
    db.query.coupons.findMany({ orderBy: desc(schema.coupons.createdAt) }),
    // how much each code has taken off, from orders that weren't cancelled
    db
      .select({ code: schema.orders.couponCode, off: sql<number>`coalesce(sum(${schema.orders.discount}),0)::int` })
      .from(schema.orders)
      .where(sql`${schema.orders.couponCode} is not null and ${schema.orders.status} <> 'CANCELLED'`)
      .groupBy(schema.orders.couponCode),
  ]);
  const off = new Map(given.map((g) => [g.code, g.off]));
  const now = new Date();

  return (
    <>
      <PageHead title="Discount codes" sub="Codes customers type at checkout. The discount is worked out by the server and comes out of VYBECAI's commission, so each brand still gets its full share." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)] xl:items-start">
        <Card title="New code"><CouponForm /></Card>
        <Card title={`Your codes (${codes.length})`}>
          {codes.length === 0 ? (
            <Empty>No codes yet. Make one on the left, for example VYBE10 for 10% off.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {codes.map((c) => {
                const st = status(c, now);
                return (
                  <li key={c.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold tracking-wide" dir="ltr">{c.code}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${st.tone}`}>{st.label}</span>
                      </div>
                      <p className="mt-1 text-sm">{couponLabel(c.kind, c.value)}{c.minSubtotal > 0 && <span className="text-muted"> · on orders over {egp(c.minSubtotal)}</span>}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        Used {c.usedCount}{c.maxUses != null ? ` of ${c.maxUses}` : ""} time{c.usedCount === 1 && c.maxUses == null ? "" : "s"}
                        {off.get(c.code) ? ` · ${egp(off.get(c.code)!)} given` : ""}
                        {c.startsAt ? ` · from ${when(c.startsAt)}` : ""}
                        {c.endsAt ? ` · until ${when(c.endsAt)}` : ""}
                      </p>
                    </div>
                    <CouponRowActions id={c.id} code={c.code} active={c.active} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
