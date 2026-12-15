import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import MarkAllRead from "@/components/admin/MarkAllRead";
import { Empty, PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { dateTime } from "@/lib/format";

export const metadata = { title: "Notifications" };

export default async function Notifications() {
  const u = await requireAdmin();
  const rows = await db.query.notifications.findMany({ where: eq(schema.notifications.userId, u.id), orderBy: desc(schema.notifications.createdAt), limit: 100 });
  const unread = rows.filter((r) => !r.read).length;
  const email = !!process.env.SMTP_HOST;

  return (
    <>
      <PageHead
        title="Notifications"
        sub={`${unread} unread · ${u.role === "OWNER" ? "you're notified of every order" : "you're notified of orders that include your brand"}${email ? " · also sent by email" : ""}`}
        action={unread > 0 ? <MarkAllRead /> : undefined}
      />
      {rows.length === 0 ? (
        <Empty>Nothing yet. New orders will show up here.</Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((n) => (
            <li key={n.id}>
              <Link
                href={u.role === "OWNER" && n.orderId ? `/admin/orders/${n.orderId}` : "/admin"}
                className={`flex gap-4 rounded-2xl border p-4 ${n.read ? "border-line bg-white" : "border-ink/30 bg-white shadow-sm"}`}
              >
                <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${n.read ? "bg-line" : "bg-pink-deep"}`} aria-label={n.read ? "Read" : "Unread"} />
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${n.read ? "" : "font-semibold"}`}>{n.title}</p>
                  <p className="mt-1 text-sm whitespace-pre-line text-muted">{n.body}</p>
                </div>
                <span className="shrink-0 text-xs text-muted">{dateTime(n.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
