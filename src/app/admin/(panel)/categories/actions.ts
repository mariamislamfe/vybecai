"use server";

import { asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { assertOwner } from "@/lib/auth";
import { uniqueSlug } from "@/lib/slug";

export type CatState = { error?: string; ok?: string } | null;
const catInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Name is too short.").max(40),
  tagline: z.string().trim().max(120),
  color: z.string().regex(/^#[0-9a-f]{6}$/, "Pick a bag colour.").nullable(),
  active: z.boolean(),
});

export async function saveCategory(_: CatState, fd: FormData): Promise<CatState> {
  await assertOwner();
  const rawColor = String(fd.get("color") ?? "").trim().toLowerCase();
  const p = catInput.safeParse({
    id: fd.get("id") || undefined,
    name: fd.get("name"),
    tagline: fd.get("tagline") ?? "",
    color: rawColor && fd.get("colorAuto") !== "on" ? rawColor : null,
    active: fd.get("active") === "on",
  });
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  const clash = await db.query.categories.findFirst({ where: sql`lower(${schema.categories.name}) = ${d.name.toLowerCase()}` });
  if (clash && clash.id !== d.id) return { error: "A category with that name exists." };
  const slug = await uniqueSlug(schema.categories, d.name, d.id);
  if (d.id) {
    await db.update(schema.categories).set({ name: d.name, tagline: d.tagline, color: d.color, active: d.active, slug }).where(eq(schema.categories.id, d.id));
  } else {
    const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${schema.categories.sortOrder}),0)::int` }).from(schema.categories);
    await db.insert(schema.categories).values({ name: d.name, tagline: d.tagline, color: d.color, active: d.active, slug, sortOrder: max + 1 });
  }
  revalidatePath("/", "layout");
  return { ok: d.id ? "Saved." : "Category added." };
}

export async function moveCategory(id: string, dir: -1 | 1) {
  await assertOwner();
  const all = await db.query.categories.findMany({ orderBy: asc(schema.categories.sortOrder) });
  const i = all.findIndex((c) => c.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  await db.transaction(async (tx) => {
    for (const [k, c] of all.entries()) await tx.update(schema.categories).set({ sortOrder: k }).where(eq(schema.categories.id, c.id));
  });
  revalidatePath("/", "layout");
}

export async function deleteCategory(id: string): Promise<{ error?: string }> {
  await assertOwner();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.products).where(eq(schema.products.categoryId, id));
  if (n) return { error: `It still has ${n} product${n === 1 ? "" : "s"}. Move or delete them first, or hide the category instead.` };
  await db.delete(schema.categories).where(eq(schema.categories.id, id));
  revalidatePath("/", "layout");
  return {};
}
