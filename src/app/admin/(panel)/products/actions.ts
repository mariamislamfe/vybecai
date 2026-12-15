"use server";

import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { assertOwner } from "@/lib/auth";
import { deleteImage } from "@/lib/images";
import { uniqueSlug } from "@/lib/slug";

const egpToPiasters = z.coerce.number().min(0).max(10_000_000).transform((v) => Math.round(v * 100));
const uploadUrl = (folder: string) => z.string().regex(new RegExp(`^/uploads/${folder}/[a-f0-9-]{36}\\.webp$`), "Invalid image");

const productInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Name is too short.").max(120, "Name is too long (120 max)."),
  description: z.string().trim().max(4000),
  brandId: z.string().uuid("Choose a brand."),
  categoryId: z.string().uuid("Choose a category."),
  collectionId: z.union([z.literal(""), z.null(), z.string().uuid()]).optional().transform((v) => v || null),
  price: egpToPiasters.refine((v) => v > 0, "Enter a price."),
  compareAt: z.union([z.literal(""), z.null(), egpToPiasters]).transform((v) => (typeof v === "number" && v > 0 ? v : null)),
  optionName: z.string().trim().min(1).max(30),
  option2Name: z.string().trim().max(30).nullish().transform((v) => v || null),
  sizeGuide: z
    .object({
      fields: z.array(z.string().trim().min(1).max(30)).max(6),
      rows: z
        .array(
          z.object({
            size: z.string().trim().min(1, "Every size-chart row needs a size.").max(20),
            values: z.array(z.string().trim().max(20)).max(6),
            maxKg: z.union([z.literal(""), z.null(), z.coerce.number().int().min(30).max(250)]).transform((v) => (typeof v === "number" ? v : null)),
          }),
        )
        .max(12),
      note: z.string().trim().max(300),
    })
    .nullish()
    .transform((g) => (g && g.rows.length ? { ...g, rows: g.rows.map((r) => ({ ...r, values: g.fields.map((_, i) => r.values[i] ?? "") })) } : null)),
  active: z.boolean(),
  featured: z.boolean(),
  images: z
    .array(
      z.object({
        url: uploadUrl("products"),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
        optionValue: z.string().trim().max(40).nullish().transform((v) => v || null),
      }),
    )
    .max(24, "24 photos max."),
  variants: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        name: z.string().trim().min(1, "Every option needs a name.").max(40),
        option2: z.string().trim().max(40).nullish().transform((v) => v || null),
        price: z.union([z.literal(""), z.null(), egpToPiasters]).transform((v) => (typeof v === "number" && v > 0 ? v : null)),
        stock: z.coerce.number().int("Stock must be a whole number.").min(0, "Stock can't be negative.").max(100000),
      }),
    )
    .min(1, "Add at least one option (e.g. a size).")
    .max(80),
});
export type ProductInput = z.input<typeof productInput>;

export async function saveProduct(raw: ProductInput): Promise<{ error?: string; id?: string }> {
  await assertOwner();
  const parsed = productInput.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (d.compareAt !== null && d.compareAt <= d.price) return { error: "“Was” price must be higher than the price, or empty." };
  if (d.option2Name) {
    const missing = d.variants.find((v) => !v.option2);
    if (missing) return { error: `Fill in the ${d.option2Name.toLowerCase()} for “${missing.name}”, or clear the second option.` };
  } else for (const v of d.variants) v.option2 = null;
  const names = d.variants.map((v) => `${v.name}\u0000${v.option2 ?? ""}`.toLowerCase());
  if (new Set(names).size !== names.length) return { error: "Two options are the same." };
  // a photo can be tied only to one of this product's own first-option values
  const values1 = new Set(d.variants.map((v) => v.name));
  for (const im of d.images) if (im.optionValue && !values1.has(im.optionValue)) im.optionValue = null;

  const [brand, cat] = await Promise.all([
    db.query.brands.findFirst({ where: eq(schema.brands.id, d.brandId) }),
    db.query.categories.findFirst({ where: eq(schema.categories.id, d.categoryId) }),
  ]);
  if (!brand) return { error: "That brand no longer exists." };
  if (!cat) return { error: "That category no longer exists." };
  if (d.collectionId) {
    const sec = await db.query.collections.findFirst({ where: eq(schema.collections.id, d.collectionId) });
    if (!sec || sec.brandId !== d.brandId) return { error: "That section belongs to another brand. Choose again." };
  }

  const existing = d.id ? await db.query.products.findFirst({ where: eq(schema.products.id, d.id), with: { images: true, variants: true } }) : null;
  if (d.id && !existing) return { error: "This product was deleted." };
  // variant ids must belong to this product
  const ownIds = new Set(existing?.variants.map((v) => v.id) ?? []);
  if (d.variants.some((v) => v.id && !ownIds.has(v.id))) return { error: "Options changed in another tab. Reload and try again." };

  const slug = await uniqueSlug(schema.products, `${brand.name} ${d.name}`, d.id);
  const values = {
    slug,
    name: d.name,
    description: d.description,
    brandId: d.brandId,
    categoryId: d.categoryId,
    collectionId: d.collectionId,
    price: d.price,
    compareAt: d.compareAt,
    optionName: d.optionName,
    option2Name: d.option2Name,
    sizeGuide: d.sizeGuide,
    active: d.active,
    featured: d.featured,
    updatedAt: new Date(),
  };

  const id = await db.transaction(async (tx) => {
    let pid = d.id;
    if (pid) await tx.update(schema.products).set(values).where(eq(schema.products.id, pid));
    else [{ id: pid }] = await tx.insert(schema.products).values(values).returning({ id: schema.products.id });

    // the brand automatically appears in this category
    await tx.insert(schema.brandCategories).values({ brandId: d.brandId, categoryId: d.categoryId }).onConflictDoNothing();

    await tx.delete(schema.productImages).where(eq(schema.productImages.productId, pid!));
    if (d.images.length) await tx.insert(schema.productImages).values(d.images.map((im, i) => ({ ...im, productId: pid!, sortOrder: i })));

    const keep = d.variants.filter((v) => v.id).map((v) => v.id!);
    await tx.delete(schema.variants).where(and(eq(schema.variants.productId, pid!), keep.length ? notInArray(schema.variants.id, keep) : undefined));
    for (const [i, v] of d.variants.entries()) {
      if (v.id) await tx.update(schema.variants).set({ name: v.name, option2: v.option2, price: v.price, stock: v.stock, sortOrder: i }).where(eq(schema.variants.id, v.id));
      else await tx.insert(schema.variants).values({ productId: pid!, name: v.name, option2: v.option2, price: v.price, stock: v.stock, sortOrder: i });
    }
    return pid!;
  });

  // remove files of photos taken off the product
  const kept = new Set(d.images.map((i) => i.url));
  for (const im of existing?.images ?? []) if (!kept.has(im.url)) await deleteIfUnused(im.url);

  revalidatePath("/", "layout");
  return { id };
}

/* Past orders show the photo they were placed with, so keep files they still point to. */
async function deleteIfUnused(url: string) {
  const [[{ a }], [{ b }]] = await Promise.all([
    db.select({ a: sql<number>`count(*)::int` }).from(schema.orderItems).where(eq(schema.orderItems.image, url)),
    db.select({ b: sql<number>`count(*)::int` }).from(schema.productImages).where(eq(schema.productImages.url, url)),
  ]);
  if (!a && !b) await deleteImage(url);
}

export async function deleteProduct(id: string): Promise<{ error?: string }> {
  await assertOwner();
  const p = await db.query.products.findFirst({ where: eq(schema.products.id, id), with: { images: true } });
  if (!p) return {};
  // past orders keep their own copy of name, price and photo
  await db.delete(schema.products).where(eq(schema.products.id, id));
  for (const im of p.images) await deleteIfUnused(im.url);
  revalidatePath("/", "layout");
  return {};
}

export async function setProductsActive(ids: string[], active: boolean) {
  await assertOwner();
  const safe = z.array(z.string().uuid()).max(200).parse(ids);
  if (safe.length) await db.update(schema.products).set({ active, updatedAt: new Date() }).where(inArray(schema.products.id, safe));
  revalidatePath("/", "layout");
}
