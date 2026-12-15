import { isSameOriginJson } from "@/lib/http";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import { getCustomer } from "@/lib/auth";
import { CheckoutError, checkoutSchema, placeOrder } from "@/lib/orders";
import { sendOrderEmails } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { CUSTOMER_COOKIE, setSessionCookie } from "@/lib/session";

const body = checkoutSchema.extend({
  createAccount: z.boolean().optional(),
  password: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  if (!isSameOriginJson(req)) return Response.json({ error: "Bad request" }, { status: 400 });
  const rl = await rateLimit("order", 8, 600);
  if (!rl.ok) {
    return Response.json({ error: "Too many orders from this connection. Try again in a few minutes." }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "form");
      fieldErrors[k] ??= issue.message;
    }
    return Response.json({ error: "Check the highlighted fields.", fieldErrors }, { status: 400 });
  }
  const input = parsed.data;

  // optional account: only when asked, with an email and a real password
  const signedIn = await getCustomer();
  let newAccount: { email: string; hash: string } | null = null;
  if (!signedIn && input.createAccount) {
    if (!input.email) return Response.json({ error: "Add your email to create an account.", fieldErrors: { email: "Needed for your account." } }, { status: 400 });
    if (!input.password || input.password.length < 8) return Response.json({ error: "Password must be at least 8 characters.", fieldErrors: { password: "At least 8 characters." } }, { status: 400 });
    const taken = await db.query.customers.findFirst({ where: eq(schema.customers.email, input.email.toLowerCase()) });
    if (taken) return Response.json({ error: "That email already has an account. Sign in, or check out as a guest.", fieldErrors: { email: "Already registered." } }, { status: 409 });
    newAccount = { email: input.email.toLowerCase(), hash: await bcrypt.hash(input.password, 12) };
  }

  try {
    const { order, created } = await placeOrder(input, signedIn?.id ?? null);

    if (created && newAccount) {
      const [c] = await db
        .insert(schema.customers)
        .values({ email: newAccount.email, name: input.name, phone: input.phone, passwordHash: newAccount.hash, governorate: input.governorate, city: input.city, address: input.address })
        .onConflictDoNothing()
        .returning();
      if (c) {
        await db.update(schema.orders).set({ customerId: c.id }).where(eq(schema.orders.id, order.id));
        await setSessionCookie(CUSTOMER_COOKIE, { sub: c.id, v: c.tokenVersion, kind: "customer" });
      }
    }
    if (created) after(() => sendOrderEmails(order.id).catch((e) => console.error(e)));

    return Response.json({ number: order.number, token: order.accessToken }, { status: created ? 201 : 200, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof CheckoutError) return Response.json({ error: e.message, code: e.code }, { status: 409 });
    console.error("order failed", e);
    return Response.json({ error: "We couldn't place your order. Please try again." }, { status: 500 });
  }
}
