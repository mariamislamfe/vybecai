"use server";

import bcrypt from "bcryptjs";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { assertOwner } from "@/lib/auth";
import { deleteImage } from "@/lib/images";
import { uniqueSlug } from "@/lib/slug";

const img = z.object({ url: z.string().regex(/^\/uploads\/brands\/[a-f0-9-]{36}\.webp$/), width: z.number(), height: z.number() }).nullable();

const brandInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Name is too short.").max(60),
  description: z.string().trim().max(600),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a brand colour."),
  commissionPct: z.coerce.number().min(0, "Commission can't be negative.").max(90, "Commission can't exceed 90%."),
  active: z.boolean(),
  logo: img,
  cover: img,
  categoryIds: z.array(z.string().uuid()).max(20),
});
export type BrandInput = z.input<typeof brandInput>;

export async function saveBrand(raw: BrandInput): Promise<{ error?: string; id?: string }> {
  await assertOwner();
  const p = brandInput.safeParse(raw);
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  const existing = d.id ? await db.query.brands.findFirst({ where: eq(schema.brands.id, d.id) }) : null;
  if (d.id && !existing) return { error: "This brand was deleted." };
  const clash = await db.query.brands.findFirst({ where: sql`lower(${schema.brands.name}) = ${d.name.toLowerCase()}` });
  if (clash && clash.id !== d.id) return { error: "Another brand already has that name." };

  const slug = await uniqueSlug(schema.brands, d.name, d.id);
  const values = {
    name: d.name,
    slug,
    description: d.description,
    accent: d.accent.toUpperCase(),
    commissionBps: Math.round(d.commissionPct * 100),
    active: d.active,
    logo: d.logo?.url ?? null,
    cover: d.cover?.url ?? null,
  };
  const id = await db.transaction(async (tx) => {
    let bid = d.id;
    if (bid) await tx.update(schema.brands).set(values).where(eq(schema.brands.id, bid));
    else [{ id: bid }] = await tx.insert(schema.brands).values(values).returning({ id: schema.brands.id });
    await tx.delete(schema.brandCategories).where(eq(schema.brandCategories.brandId, bid!));
    if (d.categoryIds.length) await tx.insert(schema.brandCategories).values([...new Set(d.categoryIds)].map((c) => ({ brandId: bid!, categoryId: c }))).onConflictDoNothing();
    return bid!;
  });
  if (existing?.logo && existing.logo !== values.logo) await deleteImage(existing.logo);
  if (existing?.cover && existing.cover !== values.cover) await deleteImage(existing.cover);
  revalidatePath("/", "layout");
  return { id };
}

/* Removes the brand and its products. Past orders keep the brand name, prices and commission. */
export async function deleteBrand(id: string): Promise<{ error?: string }> {
  await assertOwner();
  const b = await db.query.brands.findFirst({ where: eq(schema.brands.id, id) });
  if (!b) return {};
  await db.transaction(async (tx) => {
    await tx.delete(schema.users).where(and(eq(schema.users.brandId, id), eq(schema.users.role, "BRAND_ADMIN")));
    await tx.delete(schema.brands).where(eq(schema.brands.id, id));
  });
  await deleteImage(b.logo);
  await deleteImage(b.cover);
  revalidatePath("/", "layout");
  return {};
}

const userInput = z.object({
  brandId: z.string().uuid(),
  name: z.string().trim().min(2, "Enter a name.").max(80),
  email: z.email("Enter a valid email.").max(120),
  password: z.string().min(8, "Starting password must be at least 8 characters.").max(200),
});

export async function addBrandAdmin(_: { error?: string; ok?: string } | null, fd: FormData): Promise<{ error?: string; ok?: string }> {
  await assertOwner();
  const p = userInput.safeParse({ brandId: fd.get("brandId"), name: fd.get("name"), email: String(fd.get("email") ?? "").trim().toLowerCase(), password: fd.get("password") });
  if (!p.success) return { error: p.error.issues[0].message };
  const brand = await db.query.brands.findFirst({ where: eq(schema.brands.id, p.data.brandId) });
  if (!brand) return { error: "Brand not found." };
  const taken = await db.query.users.findFirst({ where: eq(schema.users.email, p.data.email) });
  if (taken) return { error: "That email already has a dashboard account." };
  await db.insert(schema.users).values({
    name: p.data.name,
    email: p.data.email,
    passwordHash: await bcrypt.hash(p.data.password, 12),
    role: "BRAND_ADMIN",
    brandId: brand.id,
  });
  revalidatePath(`/admin/brands/${brand.id}`);
  return { ok: `Added. Share the dashboard link (/admin) and the starting password with ${p.data.name} privately — they can change it under Password.` };
}

export async function removeBrandAdmin(userId: string) {
  await assertOwner();
  await db.delete(schema.users).where(and(eq(schema.users.id, userId), eq(schema.users.role, "BRAND_ADMIN")));
  revalidatePath("/admin/brands", "layout");
}

const sectionsInput = z.object({
  brandId: z.string().uuid(),
  items: z
    .array(z.object({ id: z.string().uuid().optional(), name: z.string().trim().min(1, "Every section needs a name.").max(30, "Section names: 30 characters max.") }))
    .max(20, "20 sections max."),
});

/* The brand's sections (e.g. Women / Men / Unisex), in the order shoppers see them.
   Removing a section keeps its products; they just show under "All". */
export async function saveSections(raw: z.input<typeof sectionsInput>): Promise<{ error?: string; ok?: string }> {
  await assertOwner();
  const p = sectionsInput.safeParse(raw);
  if (!p.success) return { error: p.error.issues[0].message };
  const { brandId, items } = p.data;
  const slugOf = (s: string) => s.toLowerCase().normalize("NFKD").replace(/&/g, "and").replace(/[^a-z0-9\u0600-\u06ff]+/g, "-").replace(/(^-|-$)/g, "") || "section";
  const slugs = items.map((i) => slugOf(i.name));
  if (new Set(slugs).size !== slugs.length) return { error: "Two sections have the same name." };
  const existing = await db.query.collections.findMany({ where: eq(schema.collections.brandId, brandId) });
  const own = new Set(existing.map((c) => c.id));
  if (items.some((i) => i.id && !own.has(i.id))) return { error: "Sections changed in another tab. Reload and try again." };

  await db.transaction(async (tx) => {
    const keep = new Set(items.filter((i) => i.id).map((i) => i.id!));
    for (const c of existing) if (!keep.has(c.id)) await tx.delete(schema.collections).where(eq(schema.collections.id, c.id));
    // free the slugs first so renames that swap names don't collide
    for (const [i, it] of items.entries()) if (it.id) await tx.update(schema.collections).set({ slug: `tmp-${i}-${it.id}` }).where(eq(schema.collections.id, it.id));
    for (const [i, it] of items.entries()) {
      if (it.id) await tx.update(schema.collections).set({ name: it.name, slug: slugs[i], sortOrder: i }).where(eq(schema.collections.id, it.id));
      else await tx.insert(schema.collections).values({ brandId, name: it.name, slug: slugs[i], sortOrder: i });
    }
  });
  revalidatePath("/", "layout");
  return { ok: "Sections saved." };
}
