import { isSameOriginJson } from "@/lib/http";
import { z } from "zod";
import { cartLinesSchema, quoteCart } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";

const body = z.object({ lines: cartLinesSchema, code: z.string().trim().max(30).optional() });

/* Prices the bag from the database. Used by the bag drawer, the bag page and checkout. */
export async function POST(req: Request) {
  if (!isSameOriginJson(req)) return Response.json({ error: "Bad request" }, { status: 400 });
  const rl = await rateLimit("quote", 120, 60);
  if (!rl.ok) return Response.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid bag" }, { status: 400 });

  // trying codes is limited separately, so nobody can guess them by the thousand
  const code = parsed.data.code || undefined;
  if (code) {
    const cl = await rateLimit("coupon", 20, 600);
    if (!cl.ok) return Response.json({ error: "Too many codes tried. Wait a few minutes." }, { status: 429, headers: { "Retry-After": String(cl.retryAfter) } });
  }
  const q = await quoteCart(parsed.data.lines, code);
  return Response.json(
    {
      ...q,
      // internal numbers stay on the server
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      lines: q.lines.map(({ commissionBps, brandId, categoryId, ...l }) => l),
      coupon: q.coupon ? { code: q.coupon.code, label: q.coupon.label } : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
