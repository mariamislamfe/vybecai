import { z } from "zod";
import { isSameOriginJson } from "@/lib/http";
import { getCardsByIds } from "@/lib/catalog";
import { rateLimit } from "@/lib/rate-limit";

const body = z.object({ ids: z.array(z.string().min(1).max(64)).max(100) });

/* The wishlist lives in the shopper's browser; this turns its product ids into cards with today's prices. */
export async function POST(req: Request) {
  if (!isSameOriginJson(req)) return Response.json({ error: "Bad request" }, { status: 400 });
  const rl = await rateLimit("wishlist", 60, 60);
  if (!rl.ok) return Response.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid list" }, { status: 400 });
  const items = await getCardsByIds([...new Set(parsed.data.ids)]);
  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
