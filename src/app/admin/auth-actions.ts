"use server";

import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { assertAdmin } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { ADMIN_COOKIE, clearSessionCookie, setSessionCookie } from "@/lib/session";

export type AdminFormState = { error?: string; ok?: string } | null;

let dummy: string | null = null;
const dummyHash = async () => (dummy ??= await bcrypt.hash("not-a-real-password", 12));

export async function adminLogin(_: AdminFormState, fd: FormData): Promise<AdminFormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 120);
  const password = String(fd.get("password") ?? "").slice(0, 200);
  // per IP and per email, so one account can't be brute-forced from many IPs either
  const a = await rateLimit("admin-login-ip", 10, 900);
  const b = await rateLimit("admin-login-email", 6, 900, email);
  if (!a.ok || !b.ok) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const u = email ? await db.query.users.findFirst({ where: eq(schema.users.email, email) }) : null;
  const ok = await bcrypt.compare(password, u?.passwordHash ?? (await dummyHash()));
  if (!u || !ok) return { error: "Email or password is incorrect." };
  await setSessionCookie(ADMIN_COOKIE, { sub: u.id, v: u.tokenVersion, kind: "admin" });
  redirect("/admin");
}

export async function adminLogout() {
  await clearSessionCookie(ADMIN_COOKIE);
  redirect("/admin/login");
}

export async function changeAdminPassword(_: AdminFormState, fd: FormData): Promise<AdminFormState> {
  const u = await assertAdmin();
  const rl = await rateLimit("admin-password", 5, 900, u.id);
  if (!rl.ok) return { error: "Too many attempts. Try again in a few minutes." };
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (!(await bcrypt.compare(current, u.passwordHash))) return { error: "Current password is incorrect." };
  if (next.length < 8) return { error: "New password must be at least 8 characters." };
  if (next.length > 200) return { error: "New password is too long." };
  if (next !== confirm) return { error: "The new passwords don't match." };
  if (await bcrypt.compare(next, u.passwordHash)) return { error: "Choose a password different from the current one." };
  const [n] = await db
    .update(schema.users)
    .set({ passwordHash: await bcrypt.hash(next, 12), tokenVersion: sql`${schema.users.tokenVersion} + 1` })
    .where(eq(schema.users.id, u.id))
    .returning();
  // every other session is signed out; keep this one
  await setSessionCookie(ADMIN_COOKIE, { sub: n.id, v: n.tokenVersion, kind: "admin" });
  return { ok: "Password changed. Other devices have been signed out." };
}
