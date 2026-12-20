import Link from "next/link";
import { DailyBars, RankBars } from "@/components/admin/Charts";
import { Card, Empty, PageHead, Stat, StatusPill, TabLinks } from "@/components/admin/ui";
import { brandOrders, ownerOverview, RANGES, type RangeKey } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { dateTime, egp, shortDate, STATUS_LABEL } from "@/lib/format";

export default async function Overview({ searchParams }: PageProps<"/admin">) {
  const u = await requireAdmin();
  if (u.role === "BRAND_ADMIN") return <BrandHome brandId={u.brandId} />;

  const r = (await searchParams).range;
  const range: RangeKey = typeof r === "string" && r in RANGES ? (r as RangeKey) : "30";
  const days = RANGES[range];
  const s = await ownerOverview(days);
  const aov = s.totals.orders ? Math.round(s.totals.gmv / s.totals.orders) : 0;
  const top = s.brandRows[0];
  const low = s.brandRows[s.brandRows.length - 1];

  return (
    <>
      <PageHead
        title="Overview"
        sub={`Since ${shortDate(s.since)} · cancelled orders excluded`}
        action={<TabLinks current={range} items={Object.keys(RANGES).map((k) => ({ key: k, href: `/admin?range=${k}`, label: k === "365" ? "12 months" : `${k} days` }))} />}
      />

      {s.pending > 0 && (
        <Link href="/admin/orders?status=PENDING" className="mb-6 flex min-h-12 items-center justify-between rounded-2xl bg-ink px-5 py-3 text-sm text-white">
          <span><strong>{s.pending}</strong> order{s.pending === 1 ? "" : "s"} waiting for confirmation</span>
          <span aria-hidden="true">→</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label="Sales (all brands)" value={egp(s.totals.gmv)} hint="Products only, before delivery" />
        <Stat label="VYBECAI earnings" value={egp(s.totals.commission)} hint="Commission from every brand, after discount codes" />
        <Stat label="Orders" value={s.totals.orders.toLocaleString("en-US")} hint={`${s.totals.units} items sold`} />
        <Stat label="Average order" value={egp(aov)} hint={`Delivery fees: ${egp(s.totals.shipping)}`} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Sales per day">
          {s.totals.orders ? <DailyBars data={s.daily} days={days} since={s.since} /> : <Empty>No orders in this period.</Empty>}
        </Card>
        <Card title="Sales by category">
          {s.byCategory.length ? (
            <RankBars rows={s.byCategory.map((c) => ({ key: c.name, label: c.name, value: c.revenue, sub: `${c.units} items` }))} />
          ) : (
            <Empty>No sales yet.</Empty>
          )}
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Brands ranked by sales" action={<Link href="/admin/brands" className="text-xs underline-offset-4 hover:underline">Manage brands</Link>}>
          {s.brandRows.length ? (
            <>
              {top && low && top !== low && (
                <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-paper p-4">
                    <p className="eyebrow text-[10px] text-muted">▲ Top brand</p>
                    <p className="mt-1 font-semibold">{top.name}</p>
                    <p className="text-xs text-muted" dir="ltr">{egp(top.revenue)} · {top.units} items</p>
                  </div>
                  <div className="rounded-xl bg-paper p-4">
                    <p className="eyebrow text-[10px] text-muted">▼ Lowest brand</p>
                    <p className="mt-1 font-semibold">{low.name}</p>
                    <p className="text-xs text-muted" dir="ltr">{egp(low.revenue)} · {low.units} items</p>
                  </div>
                </div>
              )}
              <RankBars
                rows={s.brandRows.map((b, i) => ({
                  key: b.brandId ?? b.name,
                  label: b.name,
                  value: b.revenue,
                  dot: b.accent,
                  tag: i === 0 && b.revenue ? "Top" : i === s.brandRows.length - 1 && s.brandRows.length > 1 ? "Lowest" : undefined,
                  sub: `${b.orders} orders · ${b.units} items · VYBECAI earns ${egp(b.commission)}`,
                }))}
              />
            </>
          ) : (
            <Empty>No brands yet. <Link href="/admin/brands/new" className="underline">Add the first brand</Link>.</Empty>
          )}
        </Card>

        <div className="space-y-4">
          <Card title="Latest orders" action={<Link href="/admin/orders" className="text-xs underline-offset-4 hover:underline">All orders</Link>}>
            {s.recent.length ? (
              <ul className="divide-y divide-line">
                {s.recent.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="flex min-h-14 items-center gap-3 py-2 hover:bg-paper">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium" dir="ltr">{o.number}</p>
                        <p className="truncate text-xs text-muted">{[...new Set(o.items.map((i) => i.brandName))].join(", ")} · {dateTime(o.createdAt)}</p>
                      </div>
                      <StatusPill status={o.status} label={STATUS_LABEL[o.status]} />
                      <span className="w-24 text-end text-sm tabular-nums" dir="ltr">{egp(o.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No orders yet.</Empty>
            )}
          </Card>
          <Card title="Low stock (3 or less)">
            {s.lowStock.length ? (
              <ul className="divide-y divide-line text-sm">
                {s.lowStock.map((v) => (
                  <li key={v.id}>
                    <Link href={`/admin/products/${v.productId}`} className="flex min-h-11 items-center justify-between gap-3 py-2 hover:bg-paper">
                      <span className="min-w-0 truncate">{v.product} · {v.variant} <span className="text-muted">({v.brand})</span></span>
                      <span className={`shrink-0 font-medium ${v.stock === 0 ? "text-bad" : "text-warn"}`}>{v.stock === 0 ? "✕ Sold out" : `${v.stock} left`}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Everything is well stocked.</Empty>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

async function BrandHome({ brandId }: { brandId: string | null }) {
  if (!brandId) return <Empty>Your account isn&apos;t linked to a brand yet. Ask the VYBECAI team.</Empty>;
  const orders = await brandOrders(brandId);
  return (
    <>
      <PageHead title="Orders for your brand" sub="You'll get a notification here (and by email, if set up) for every new order that includes your products. Only your items are shown." />
      {orders.length === 0 ? (
        <Empty>No orders yet.</Empty>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Card key={o.number}>
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-semibold" dir="ltr">{o.number}</p>
                <StatusPill status={o.status} label={STATUS_LABEL[o.status]} />
                <p className="ms-auto text-xs text-muted">{dateTime(o.createdAt)} · {o.name}, {o.city}, {o.governorate}</p>
              </div>
              <ul className="mt-3 divide-y divide-line border-t border-line text-sm">
                {o.lines.map((l, i) => (
                  <li key={i} className="flex justify-between gap-3 py-2">
                    <span>{l.product} · {l.variant} × {l.quantity}</span>
                    <span className="tabular-nums" dir="ltr">{egp(l.lineTotal)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
