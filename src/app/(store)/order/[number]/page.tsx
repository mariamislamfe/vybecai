import crypto from "node:crypto";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import PurchaseTracker from "@/components/store/PurchaseTracker";
import { Spark } from "@/components/store/Icons";
import { getCustomer } from "@/lib/auth";
import { egp, shortDate, STATUS_LABEL } from "@/lib/format";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

function sameToken(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/* The thank-you view (and the purchase pixel) only for a fresh order. */
function placedWithin(createdAt: Date, minutes: number) {
  return Date.now() - new Date(createdAt).getTime() < minutes * 60 * 1000;
}

export default async function OrderPage({ params, searchParams }: PageProps<"/order/[number]">) {
  const { number } = await params;
  const t = (await searchParams).t;
  const order = await db.query.orders.findFirst({
    where: eq(schema.orders.number, decodeURIComponent(number)),
    with: { items: true },
  });
  if (!order) notFound();
  // visible with the private link from checkout, or to the signed-in customer who placed it
  const customer = await getCustomer();
  const allowed = (typeof t === "string" && sameToken(t, order.accessToken)) || (customer && order.customerId === customer.id);
  if (!allowed) notFound();

  const byBrand = new Map<string, typeof order.items>();
  for (const it of order.items) byBrand.set(it.brandName, [...(byBrand.get(it.brandName) ?? []), it]);
  const justPlaced = placedWithin(order.createdAt, 30);

  return (
    <div className="wrap max-w-3xl pt-[100px] md:pt-[120px]">
      {justPlaced && (
        <PurchaseTracker
          number={order.number}
          total={order.total}
          items={order.items.map((i) => ({ id: i.productId ?? i.variantId ?? i.id, name: i.productName, price: i.unitPrice, quantity: i.quantity }))}
        />
      )}
      <p className="eyebrow flex items-center gap-2 text-pink-deep"><Spark className="size-3" /> {justPlaced ? "Order placed" : STATUS_LABEL[order.status]}</p>
      <h1 className="display mt-4 text-[clamp(34px,9vw,104px)] leading-[0.9]">
        {justPlaced ? <>Thank you,<br />{order.name.split(" ")[0]}.</> : <>Order <span dir="ltr">{order.number}</span></>}
      </h1>
      <p className="mt-6 max-w-lg text-muted">
        Order <strong className="text-ink" dir="ltr">{order.number}</strong> · {shortDate(order.createdAt)}. We&apos;ll call{" "}
        <span dir="ltr" className="text-ink">{order.phone}</span> to confirm. Pay <strong className="text-ink" dir="ltr">{egp(order.total)}</strong> in cash on delivery.
      </p>
      {justPlaced && <p className="mt-3 text-sm text-muted">Bookmark this page to check your order later.</p>}

      <div className="mt-12 space-y-8">
        {[...byBrand].map(([brand, items]) => (
          <section key={brand}>
            <p className="eyebrow mb-3">{brand}</p>
            <ul className="divide-y divide-line border-y border-line">
              {items.map((it) => (
                <li key={it.id} className="flex gap-4 py-4">
                  <span className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-lg bg-paper">
                    {it.image && <Image src={it.image} alt="" fill sizes="64px" className="object-cover" />}
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium break-words">{it.productName}</p>
                    <p className="text-xs text-muted">{it.variantName} · × {it.quantity}</p>
                  </div>
                  <p className="text-sm" dir="ltr">{egp(it.lineTotal)}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <dl className="mt-8 ms-auto max-w-xs space-y-2 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd dir="ltr">{egp(order.subtotal)}</dd></div>
        {order.discount > 0 && <div className="flex justify-between text-ok"><dt>Code <span dir="ltr">{order.couponCode}</span></dt><dd dir="ltr">−{egp(order.discount)}</dd></div>}
        <div className="flex justify-between"><dt>Delivery</dt><dd dir="ltr">{order.shipping === 0 ? "Free" : egp(order.shipping)}</dd></div>
        <div className="flex justify-between border-t border-line pt-3 text-base font-semibold"><dt>Total (cash)</dt><dd dir="ltr">{egp(order.total)}</dd></div>
      </dl>

      <div className="mt-10 rounded-2xl bg-paper p-5 text-sm">
        <p className="label mb-2">Delivering to</p>
        <p className="break-words">{order.name}</p>
        <p className="break-words text-muted">{order.address}, {order.city}, {order.governorate}</p>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-solid">Keep shopping</Link>
        {customer && <Link href="/account" className="btn btn-ghost">Your orders</Link>}
      </div>
    </div>
  );
}
