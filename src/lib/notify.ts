import "server-only";
import { siteUrl } from "./site";
import { eq, inArray, or } from "drizzle-orm";
import nodemailer from "nodemailer";
import { db, schema, type Tx } from "@/db";
import { egp } from "./format";
import { getSetting } from "./settings";

type Order = typeof schema.orders.$inferSelect;
type Item = { brandId: string | null; brandName: string; productName: string; variantName: string; quantity: number; lineTotal: number };

/* In-dashboard notifications, written in the same transaction as the order. */
export async function createOrderNotifications(tx: Tx, order: Order, items: Item[]) {
  const brandIds = [...new Set(items.map((i) => i.brandId).filter((x): x is string => !!x))];
  const recipients = await tx.query.users.findMany({
    where: or(eq(schema.users.role, "OWNER"), brandIds.length ? inArray(schema.users.brandId, brandIds) : undefined),
  });
  const rows = recipients.map((u) => {
    if (u.role === "OWNER") {
      const brandsLine = [...new Set(items.map((i) => i.brandName))].join(", ");
      return {
        userId: u.id,
        orderId: order.id,
        title: `New order ${order.number} · ${egp(order.total)}`,
        body: `${order.name} (${order.governorate}) · ${items.length} item${items.length > 1 ? "s" : ""} from ${brandsLine}`,
      };
    }
    const mine = items.filter((i) => i.brandId === u.brandId);
    const total = mine.reduce((s, i) => s + i.lineTotal, 0);
    return {
      userId: u.id,
      orderId: order.id,
      title: `New order ${order.number} · ${egp(total)}`,
      body: mine.map((i) => `${i.quantity} × ${i.productName} (${i.variantName})`).join(", "),
    };
  });
  if (rows.length) await tx.insert(schema.notifications).values(rows);
}

/* Email copies, sent after the response. Skipped quietly when SMTP isn't configured. */
export async function sendOrderEmails(orderId: string) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_FROM) return;
  const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId), with: { items: true } });
  if (!order) return;
  const brandIds = [...new Set(order.items.map((i) => i.brandId).filter((x): x is string => !!x))];
  const users = await db.query.users.findMany({
    where: or(eq(schema.users.role, "OWNER"), brandIds.length ? inArray(schema.users.brandId, brandIds) : undefined),
  });
  const store = await getSetting("store");
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT) === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
  });
  const lines = (items: typeof order.items) =>
    items.map((i) => `• ${i.quantity} × ${i.productName} (${i.variantName}) — ${i.brandName} — ${egp(i.lineTotal)}`).join("\n");
  const site = siteUrl();

  const ownerTo = [...new Set([...users.filter((u) => u.role === "OWNER").map((u) => u.email), ...store.notifyEmails])];
  const jobs: Promise<unknown>[] = [];
  if (ownerTo.length) {
    jobs.push(
      transport.sendMail({
        from: SMTP_FROM,
        to: ownerTo,
        subject: `New order ${order.number} · ${egp(order.total)}`,
        text: `${order.name} · ${order.phone}\n${order.address}, ${order.city}, ${order.governorate}\n\n${lines(order.items)}${order.discount > 0 ? `\n\nCode ${order.couponCode}: −${egp(order.discount)}` : ""}\n\nTotal ${egp(order.total)} (cash on delivery)\n${site}/admin/orders/${order.id}`,
      }),
    );
  }
  for (const u of users.filter((u) => u.role === "BRAND_ADMIN")) {
    const mine = order.items.filter((i) => i.brandId === u.brandId);
    if (!mine.length) continue;
    jobs.push(
      transport.sendMail({
        from: SMTP_FROM,
        to: u.email,
        subject: `New VYBECAI order ${order.number}`,
        text: `You have a new order on VYBECAI:\n\n${lines(mine)}\n\n${site}/admin`,
      }),
    );
  }
  const results = await Promise.allSettled(jobs);
  results.filter((r) => r.status === "rejected").forEach((r) => console.error("order email failed", (r as PromiseRejectedResult).reason));
}
