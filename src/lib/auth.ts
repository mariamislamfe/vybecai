import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { ADMIN_COOKIE, CUSTOMER_COOKIE, readSession } from "./session";

export type AdminUser = typeof schema.users.$inferSelect;
export type Customer = typeof schema.customers.$inferSelect;

/* Every admin page, server action and API route goes through one of these. */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const s = await readSession(ADMIN_COOKIE, "admin");
  if (!s) return null;
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, s.sub) });
  if (!user || user.tokenVersion !== s.v) return null;
  return user;
});

export async function requireAdmin(): Promise<AdminUser> {
  const u = await getAdmin();
  if (!u) redirect("/admin/login");
  return u;
}

export async function requireOwner(): Promise<AdminUser> {
  const u = await requireAdmin();
  if (u.role !== "OWNER") redirect("/admin");
  return u;
}

/* For server actions: throw instead of redirecting, so a forged call gets nothing. */
export async function assertOwner(): Promise<AdminUser> {
  const u = await getAdmin();
  if (!u || u.role !== "OWNER") throw new Error("Not authorised");
  return u;
}
export async function assertAdmin(): Promise<AdminUser> {
  const u = await getAdmin();
  if (!u) throw new Error("Not authorised");
  return u;
}

export const getCustomer = cache(async (): Promise<Customer | null> => {
  const s = await readSession(CUSTOMER_COOKIE, "customer");
  if (!s) return null;
  const c = await db.query.customers.findFirst({ where: eq(schema.customers.id, s.sub) });
  if (!c || c.tokenVersion !== s.v) return null;
  return c;
});
