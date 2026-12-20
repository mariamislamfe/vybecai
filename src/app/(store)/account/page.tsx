import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { AuthForms, PasswordForm, ProfileForm } from "@/components/store/AccountForms";
import { getCustomer } from "@/lib/auth";
import { egp, GOVERNORATES, shortDate, STATUS_LABEL } from "@/lib/format";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const n = (await searchParams).next;
  const next = typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/account";
  const c = await getCustomer();

  if (!c) {
    return (
      <div className="wrap grid grid-cols-1 gap-12 pt-[100px] md:grid-cols-2 md:pt-[120px]">
        <div>
          <h1 className="display text-[clamp(34px,9vw,96px)] leading-[0.9]">Your<br />account</h1>
          <p className="mt-6 max-w-sm text-sm text-muted">
            Totally optional. You can check out as a guest any time — an account just saves your address and keeps your orders in one place.
          </p>
          <Link href="/" className="link-underline mt-4 inline-flex min-h-11 items-center text-sm">Continue shopping as a guest</Link>
        </div>
        <AuthForms next={next} />
      </div>
    );
  }

  const orders = await db.query.orders.findMany({
    where: eq(schema.orders.customerId, c.id),
    orderBy: desc(schema.orders.createdAt),
    limit: 50,
    with: { items: { columns: { id: true } } },
  });

  return (
    <div className="wrap pt-[100px] md:pt-[120px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-[clamp(32px,8vw,84px)] break-words">Hi, {c.name.split(" ")[0]}</h1>
        <form action={signOut}><button className="btn btn-ghost">Sign out</button></form>
      </div>

      <section className="mt-14" aria-labelledby="orders-h">
        <h2 id="orders-h" className="eyebrow mb-5 text-muted">Your orders</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-muted">No orders yet. <Link href="/" className="link-underline text-ink">Start shopping</Link></p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/order/${o.number}`} className="flex min-h-16 flex-wrap items-center gap-x-6 gap-y-1 py-4 hover:bg-paper">
                  <span className="font-medium" dir="ltr">{o.number}</span>
                  <span className="text-sm text-muted">{shortDate(o.createdAt)}</span>
                  <span className="text-sm text-muted">{o.items.length} item{o.items.length === 1 ? "" : "s"}</span>
                  <span className="ms-auto rounded-full bg-paper px-3 py-1 text-xs">{STATUS_LABEL[o.status]}</span>
                  <span className="text-sm font-medium" dir="ltr">{egp(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-16 grid grid-cols-1 gap-16 lg:grid-cols-2">
        <section aria-labelledby="details-h">
          <h2 id="details-h" className="eyebrow mb-5 text-muted">Delivery details</h2>
          <p className="mb-5 text-sm text-muted" dir="ltr">{c.email}</p>
          <ProfileForm governorates={[...GOVERNORATES]} p={{ name: c.name, phone: c.phone ?? "", governorate: c.governorate ?? "", city: c.city ?? "", address: c.address ?? "" }} />
        </section>
        <section aria-labelledby="pw-h">
          <h2 id="pw-h" className="eyebrow mb-5 text-muted">Password</h2>
          <PasswordForm />
        </section>
      </div>
    </div>
  );
}
