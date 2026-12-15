import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { getAdmin } from "@/lib/auth";

/* The dashboard asks every 20 s: how many unread, and the newest few (for the pop-up). */
export async function GET() {
  const u = await getAdmin();
  if (!u) return Response.json({ error: "Not authorised" }, { status: 401 });
  const mine = and(eq(schema.notifications.userId, u.id), eq(schema.notifications.read, false));
  const [[{ n }], latest] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(schema.notifications).where(mine),
    db.query.notifications.findMany({
      where: mine,
      orderBy: desc(schema.notifications.createdAt),
      limit: 3,
      columns: { id: true, title: true, body: true, orderId: true },
    }),
  ]);
  return Response.json({ unread: n, latest }, { headers: { "Cache-Control": "no-store" } });
}
