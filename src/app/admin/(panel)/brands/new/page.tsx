import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import BrandForm from "@/components/admin/BrandForm";
import { PageHead } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Add brand" };

export default async function NewBrand() {
  await requireOwner();
  const categories = await db.query.categories.findMany({ orderBy: asc(schema.categories.sortOrder), columns: { id: true, name: true } });
  return (
    <>
      <Link href="/admin/brands" className="mb-4 inline-flex min-h-11 items-center text-sm text-muted hover:text-ink">← Brands</Link>
      <PageHead title="Add brand" />
      <BrandForm categories={categories} initial={{ name: "", description: "", accent: "#474329", commissionPct: "15", active: true, logo: null, cover: null, categoryIds: [] }} />
    </>
  );
}
