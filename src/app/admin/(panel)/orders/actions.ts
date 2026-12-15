"use server";

import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { assertAdmin, assertOwner } from "@/lib/auth";

const NEXT: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

export async function setOrderStatus(orderId: string, status: string): Promise<{ error?: string }> {
  await assertOwner();
  const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId), with: { items: true } });
  if (!order) return { error: "Order not found." };
  if (!NEXT[order.status]?.includes(status)) return { error: `Can't move an order from ${order.status.toLowerCase()} to ${status.toLowerCase()}.` };

  await db.transaction(async (tx) => {
    // the status guard makes a double click a no-op instead of restocking twice
    const done = await tx
      .update(schema.orders)
      .set({
        status: status as (typeof schema.ORDER_STATUSES)[number],
        // cash is collected on delivery
        ...(status === "DELIVERED" && order.paymentMethod === "COD" ? { paymentStatus: "PAID" as const } : {}),
      })
      .where(and(eq(schema.orders.id, orderId), eq(schema.orders.status, order.status)))
      .returning({ id: schema.orders.id });
    if (!done.length) return;
    if (status === "CANCELLED") {
      for (const it of order.items) {
        if (it.variantId) await tx.update(schema.variants).set({ stock: sql`${schema.variants.stock} + ${it.quantity}` }).where(eq(schema.variants.id, it.variantId));
      }
    }
  });
  revalidatePath("/admin", "layout");
  return {};
}

export async function markNotificationsRead(ids?: string[]) {
  const u = await assertAdmin();
  await db
    .update(schema.notifications)
    .set({ read: true })
    .where(and(eq(schema.notifications.userId, u.id), ne(schema.notifications.read, true), ids?.length ? inArray(schema.notifications.id, ids) : undefined));
  revalidatePath("/admin", "layout");
}

/* Courier and tracking number, typed in by hand until a shipping company is connected
   (see src/lib/integrations.ts). */
export async function saveShipping(_: { error?: string; ok?: string } | null, fd: FormData): Promise<{ error?: string; ok?: string }> {
  await assertOwner();
  const id = String(fd.get("orderId") ?? "");
  const courier = String(fd.get("courier") ?? "").trim().slice(0, 60) || null;
  const tracking = String(fd.get("tracking") ?? "").trim() || null;
  if (!/^[0-9a-f-]{36}$/.test(id)) return { error: "Order not found." };
  if (tracking && !/^[A-Za-z0-9-]{3,60}$/.test(tracking)) return { error: "Tracking number: letters, digits and dashes only." };
  const done = await db.update(schema.orders).set({ courier, trackingNumber: tracking }).where(eq(schema.orders.id, id)).returning({ id: schema.orders.id });
  if (!done.length) return { error: "Order not found." };
  revalidatePath("/admin", "layout");
  return { ok: "Delivery details saved." };
}
