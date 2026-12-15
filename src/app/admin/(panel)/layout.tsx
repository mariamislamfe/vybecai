import type { Metadata } from "next";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import AdminNav from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · VYBECAI Dashboard" }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const u = await requireAdmin();
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.notifications)
    .where(and(eq(schema.notifications.userId, u.id), eq(schema.notifications.read, false)));
  const brand = u.brandId ? await db.query.brands.findFirst({ where: eq(schema.brands.id, u.brandId), columns: { name: true } }) : null;

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <AdminNav role={u.role} name={u.name} brandName={brand?.name ?? null} unread={n} />
      <main id="main" className="min-w-0 px-4 pt-6 pb-20 sm:px-6 lg:px-10 lg:pt-10">{children}</main>
    </div>
  );
}
