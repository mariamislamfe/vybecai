import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import OrderStatusControl from "@/components/admin/OrderStatusControl";
import ShippingForm from "@/components/admin/ShippingForm";
import { Card, PageHead, StatusPill } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";
import { dateTime, egp, STATUS_LABEL } from "@/lib/format";

export const metadata = { title: "Order" };

export default async function OrderDetail({ params }: PageProps<"/admin/orders/[id]">) {
  await requireOwner();
  const { id } = await params;
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, id), with: { items: true } });
  if (!o) notFound();

  const byBrand = new Map<string, typeof o.items>();
  for (const it of o.items) byBrand.set(it.brandName, [...(byBrand.get(it.brandName) ?? []), it]);

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex min-h-11 items-center text-sm text-muted hover:text-ink">← Orders</Link>
      <PageHead title={`Order ${o.number}`} sub={`Placed ${dateTime(o.createdAt)} · Cash on delivery`} action={<StatusPill status={o.status} label={STATUS_LABEL[o.status]} />} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          {[...byBrand].map(([brand, items]) => {
            const sub = items.reduce((s, i) => s + i.lineTotal, 0);
            const com = items.reduce((s, i) => s + i.commission, 0);
            return (
              <Card key={brand} title={brand} action={<span className="text-xs text-muted" dir="ltr">{egp(sub)} · VYBECAI {egp(com)}</span>}>
                <ul className="divide-y divide-line">
                  {items.map((it) => (
                    <li key={it.id} className="flex items-center gap-4 py-3">
                      <span className="relative aspect-[4/5] w-12 shrink-0 overflow-hidden rounded-lg bg-paper">
                        {it.image && <Image src={it.image} alt="" fill sizes="48px" className="object-cover" />}
                      </span>
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="font-medium break-words">{it.productName}</p>
                        <p className="text-xs text-muted">{it.categoryName} · {it.variantName} · {egp(it.unitPrice)} × {it.quantity}</p>
                      </div>
                      <span className="text-sm tabular-nums" dir="ltr">{egp(it.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
          <Card>
            <dl className="ms-auto max-w-xs space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd dir="ltr">{egp(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Code <span dir="ltr">{o.couponCode}</span></dt><dd dir="ltr">−{egp(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd dir="ltr">{o.shipping === 0 ? `Free${o.couponCode && o.discount === 0 ? ` (code ${o.couponCode})` : ""}` : egp(o.shipping)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Customer pays (cash)</dt><dd dir="ltr">{egp(o.total)}</dd></div>
              <div className="flex justify-between pt-2 text-ok"><dt>VYBECAI earnings</dt><dd dir="ltr">{egp(o.commission - o.discount)}</dd></div>
              {o.discount > 0 && <p className="text-xs text-muted">The code&apos;s discount comes out of VYBECAI&apos;s commission; each brand still gets its full share.</p>}
            </dl>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Status">
            <OrderStatusControl orderId={o.id} status={o.status} />
          </Card>
          <Card title="Payment & delivery">
            <p className="mb-4 flex items-center justify-between text-sm">
              <span className="text-muted">{o.paymentMethod === "COD" ? "Cash on delivery" : o.paymentMethod}</span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${o.paymentStatus === "PAID" ? "bg-ok/10 text-ok" : o.paymentStatus === "UNPAID" ? "bg-paper" : "bg-bad/10 text-bad"}`}>
                {o.paymentStatus === "PAID" ? "Paid" : o.paymentStatus === "UNPAID" ? (o.paymentMethod === "COD" ? "To collect" : "Unpaid") : o.paymentStatus === "REFUNDED" ? "Refunded" : "Failed"}
              </span>
            </p>
            <ShippingForm orderId={o.id} courier={o.courier} tracking={o.trackingNumber} />
          </Card>
          <Card title="Customer">
            <p className="font-medium break-words">{o.name}</p>
            <p className="mt-1 text-sm"><a href={`tel:${o.phone}`} className="underline underline-offset-4" dir="ltr">{o.phone}</a></p>
            {o.email && <p className="text-sm break-all text-muted" dir="ltr">{o.email}</p>}
            <p className="mt-3 text-sm break-words">{o.address}</p>
            <p className="text-sm text-muted">{o.city}, {o.governorate}</p>
            {o.notes && <p className="mt-3 rounded-xl bg-paper p-3 text-sm break-words">“{o.notes}”</p>}
            <p className="mt-3 text-xs text-muted">{o.customerId ? "Has an account" : "Guest checkout"}</p>
          </Card>
        </div>
      </div>
    </>
  );
}
