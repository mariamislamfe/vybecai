"use server";

import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { getCustomer } from "@/lib/auth";
import { GOVERNORATES } from "@/lib/format";
import { rateLimit } from "@/lib/rate-limit";
import { CUSTOMER_COOKIE, clearSessionCookie, setSessionCookie } from "@/lib/session";

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | null;

const safeNext = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/account");
// same work whether or not the email exists, so response time doesn't reveal accounts
let dummy: string | null = null;
const dummyHash = async () => (dummy ??= await bcrypt.hash("not-a-real-password", 12));

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 120);
  const password = String(fd.get("password") ?? "").slice(0, 200);
  const rl = await rateLimit("customer-login", 8, 600, email);
  if (!rl.ok) return { error: `Too many attempts. Try again in ${Math.ceil(rl.retryAfter / 60)} min.` };
  const c = email ? await db.query.customers.findFirst({ where: eq(schema.customers.email, email) }) : null;
  const ok = await bcrypt.compare(password, c?.passwordHash ?? (await dummyHash()));
  if (!c || !c.passwordHash || !ok) return { error: "Email or password is incorrect.", fields: { email } };
  await setSessionCookie(CUSTOMER_COOKIE, { sub: c.id, v: c.tokenVersion, kind: "customer" });
  redirect(safeNext(fd.get("next")));
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.email("Enter a valid email.").max(120),
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
});

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const rl = await rateLimit("customer-register", 5, 3600);
  if (!rl.ok) return { error: "Too many sign-ups from this connection. Try again later." };
  const parsed = registerSchema.safeParse({ name: fd.get("name"), email: String(fd.get("email") ?? "").trim().toLowerCase(), password: fd.get("password") });
  const fields = { name: String(fd.get("name") ?? ""), email: String(fd.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const { name, email, password } = parsed.data;
  const exists = await db.query.customers.findFirst({ where: eq(schema.customers.email, email) });
  if (exists) return { error: "That email already has an account. Sign in instead.", fields };
  const [c] = await db.insert(schema.customers).values({ name, email, passwordHash: await bcrypt.hash(password, 12) }).onConflictDoNothing().returning();
  if (!c) return { error: "That email already has an account. Sign in instead.", fields };
  // guest orders are NOT linked by email: emails aren't verified, so that would leak other people's addresses
  await setSessionCookie(CUSTOMER_COOKIE, { sub: c.id, v: c.tokenVersion, kind: "customer" });
  redirect(safeNext(fd.get("next")));
}

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  phone: z.string().transform((s) => s.replace(/[\s-]/g, "")).refine((s) => !s || /^(?:\+?20|0)?1[0125]\d{8}$/.test(s), "Enter a valid Egyptian mobile number."),
  governorate: z.union([z.enum(GOVERNORATES), z.literal("")]),
  city: z.string().trim().max(60),
  address: z.string().trim().max(300),
});

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  const c = await getCustomer();
  if (!c) return { error: "Please sign in again." };
  const parsed = profileSchema.safeParse(Object.fromEntries(["name", "phone", "governorate", "city", "address"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  await db.update(schema.customers).set({ name: d.name, phone: d.phone, governorate: d.governorate, city: d.city, address: d.address }).where(eq(schema.customers.id, c.id));
  return { ok: "Saved. Checkout will use these details." };
}

export async function changeCustomerPassword(_: FormState, fd: FormData): Promise<FormState> {
  const c = await getCustomer();
  if (!c) return { error: "Please sign in again." };
  const rl = await rateLimit("customer-password", 5, 900, c.id);
  if (!rl.ok) return { error: "Too many attempts. Try again in a few minutes." };
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (!c.passwordHash || !(await bcrypt.compare(current, c.passwordHash))) return { error: "Current password is incorrect." };
  if (next.length < 8 || next.length > 200) return { error: "New password must be at least 8 characters." };
  if (next !== confirm) return { error: "The new passwords don't match." };
  const [u] = await db
    .update(schema.customers)
    .set({ passwordHash: await bcrypt.hash(next, 12), tokenVersion: sql`${schema.customers.tokenVersion} + 1` })
    .where(eq(schema.customers.id, c.id))
    .returning();
  // other devices are signed out; this one stays signed in
  await setSessionCookie(CUSTOMER_COOKIE, { sub: u.id, v: u.tokenVersion, kind: "customer" });
  return { ok: "Password changed." };
}

export async function signOut() {
  await clearSessionCookie(CUSTOMER_COOKIE);
  redirect("/");
}
