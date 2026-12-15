import { isSameOriginJson } from "@/lib/http";
import { z } from "zod";
import { cartLinesSchema, quoteCart } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";

const body = z.object({ lines: cartLinesSchema });

/* Prices the bag from the database. Used by the bag drawer, the bag page and checkout. */
export async function POST(req: Request) {
  if (!isSameOriginJson(req)) return Response.json({ error: "Bad request" }, { status: 400 });
  const rl = await rateLimit("quote", 120, 60);
  if (!rl.ok) return Response.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid bag" }, { status: 400 });

  const q = await quoteCart(parsed.data.lines);
  return Response.json(
    {
      ...q,
      // internal numbers stay on the server
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      lines: q.lines.map(({ commissionBps, brandId, categoryId, ...l }) => l),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
