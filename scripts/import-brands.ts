/*
 * Imports the real partner brands from the product data saved in scripts/brands/*.raw.json
 * (taken from each brand's own store). Photos are downloaded once, resized and
 * converted to WebP under 200 KB like any dashboard upload.
 *
 * Usage:  npm run db:import-brands               (adds brands that aren't there yet)
 *         npm run db:import-brands -- --replace  (deletes and re-imports those brands)
 *
 * Stock: the brands' stores only say "available" or "sold out", not how many. Available
 * sizes get STOCK_WHEN_AVAILABLE units; each brand should set real numbers in the dashboard.
 */
import fs from "node:fs";
import sharp from "sharp";
import path from "node:path";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "../src/db";
import type { SizeGuide } from "../src/db/schema";
import { storeImage, deleteImage } from "../src/lib/images";

const STOCK_WHEN_AVAILABLE = 5;
const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const args = new Set(process.argv.slice(2));
const EGP = (s: string | number | null | undefined) => Math.round(Number(s || 0) * 100);

type Raw = { t: string; h: string; type: string; tags: string[]; body: string; v: [string, string, string | null, boolean][]; img: string[] };

type Planned = {
  name: string;
  slug: string;
  description: string;
  optionName: string;
  option2Name: string | null;
  sizeGuide: SizeGuide | null;
  price: number;
  compareAt: number | null;
  featured: boolean;
  variants: { name: string; option2: string | null; price: number; stock: number }[];
  images: { src: string; optionValue: string | null }[];
};

const clean = (s: string) =>
  s.replace(/ /g, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

/* ───────────────────────── Vengeance (gymwear) ───────────────────────── */

/* From the size finder on vengeancewear.org (the owner's corrected charts). */
const VG_GUIDES: Record<string, SizeGuide> = {
  "Pump Cover": {
    fields: ["Length (cm)", "Width (cm)"],
    rows: [
      { size: "M", values: ["70", "66"], maxKg: 80 },
      { size: "L", values: ["72", "68"], maxKg: 92 },
      { size: "XL", values: ["74", "70"], maxKg: null },
    ],
    note: "Oversized fit. Measurements in centimetres.",
  },
  "Compression Top": {
    fields: ["Chest (cm)", "Length (cm)"],
    rows: [
      { size: "S", values: ["42", "66"], maxKg: 70 },
      { size: "M", values: ["44", "67"], maxKg: 78 },
      { size: "L", values: ["46", "68"], maxKg: 85 },
      { size: "XL", values: ["48", "69"], maxKg: null },
    ],
    note: "Second-skin compression fit. All measurements are in centimetres; allow 1–2 cm tolerance.",
  },
  "Cut-Off": {
    fields: ["Shoulder (cm)", "Chest (cm)", "Length (cm)"],
    rows: [
      { size: "M", values: ["45", "55", "63"], maxKg: 80 },
      { size: "L", values: ["46", "58", "65"], maxKg: 92 },
      { size: "XL", values: ["47", "60", "67"], maxKg: null },
    ],
    note: "Relaxed fit. Measurements in centimetres.",
  },
};

/* The store lists every colour as its own product; here each style is one product with a colour choice. */
function vengeanceStyle(title: string): { style: string; colour: string } {
  const t = title.replace(/\s+/g, " ").trim();
  if (/^OLIVE-long sleeve compression/i.test(t)) return { style: "Long Sleeve Compression", colour: "Olive" };
  const m = t.match(/^(.*?)\s*(?:—|-)\s*([^—-]+)$/);
  if (!m) return { style: t, colour: "Default" };
  const style = m[1]
    .replace(/^Vengeance\s+/i, "")
    .replace(/^Summer Vengeance\s+/i, "Summer ")
    .replace(/\bcover\b/i, "Cover");
  const colour = m[2]
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bAnd\b/, "&");
  return { style: style.trim(), colour };
}

function planVengeance(raw: Raw[]): Planned[] {
  const groups = new Map<string, { type: string; items: { colour: string; p: Raw }[] }>();
  for (const p of raw) {
    const { style, colour } = vengeanceStyle(p.t);
    const g = groups.get(style) ?? { type: p.type, items: [] };
    g.items.push({ colour, p });
    groups.set(style, g);
  }
  const ORDER = ["Black", "White", "Grey", "Navy", "Royal Blue", "Burgundy", "Brown", "Black & White", "Grey Wash", "Olive"];
  const SIZE_ORDER = ["S", "M", "L", "XL", "XXL"];
  const out: Planned[] = [];
  for (const [style, g] of groups) {
    g.items.sort((a, b) => (ORDER.indexOf(a.colour) + 99) % 99 - (ORDER.indexOf(b.colour) + 99) % 99);
    const all = g.items.flatMap(({ colour, p }) => p.v.map(([size, price, cmp, ok]) => ({ colour, size, price: EGP(price), cmp: cmp ? EGP(cmp) : 0, ok })));
    const base = Math.min(...all.map((x) => x.price));
    const first = g.items[0].p;
    const description = clean(
      first.body
        .split("\n")
        .filter((l) => !/^colou?r\s*:/i.test(l.trim()) && l.trim() !== first.t.trim())
        .join("\n"),
    );
    out.push({
      name: `${style}`,
      slug: `vengeance-${slugify(style)}`,
      description,
      optionName: "Colour",
      option2Name: "Size",
      sizeGuide: VG_GUIDES[g.type] ?? null,
      price: base,
      compareAt: null, // offers are set by the owner in the dashboard, not copied from the brand's site
      featured: /^Gothic Pump Cover$/.test(style),
      variants: all
        .sort((a, b) => g.items.findIndex((i) => i.colour === a.colour) - g.items.findIndex((i) => i.colour === b.colour) || SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size))
        .map((x) => ({ name: x.colour, option2: x.size, price: x.price, stock: x.ok ? STOCK_WHEN_AVAILABLE : 0 })),
      images: g.items.flatMap(({ colour, p }) => p.img.map((src) => ({ src, optionValue: g.items.length > 1 ? colour : null }))),
    });
  }
  return out;
}

/* ───────────────────────── Siwa (perfumes) ───────────────────────── */

const ml = (s: string) => Number(s.match(/\d+/)?.[0] ?? 0);
const sizeLabel = (s: string) => `${ml(s)} ml`;

function planSiwa(raw: Raw[]): Planned[] {
  // store-wide banners that appear on every product
  const counts = new Map<string, number>();
  for (const p of raw) for (const u of p.img) counts.set(u, (counts.get(u) ?? 0) + 1);
  return raw.map((p) => {
    const sizes = [...p.v].sort((a, b) => ml(a[0]) - ml(b[0]));
    const multi = sizes.length > 1;
    const imgs: { src: string; optionValue: string | null }[] = [];
    const files = p.img.filter((u) => (counts.get(u) ?? 0) < 3 && !/dupe-comparison/i.test(u));
    // per bottle size: the bottle shot, then its notes card
    for (const [s] of sizes) {
      const n = ml(s);
      for (const kind of ["main", "key-notes"]) {
        const hit = files.find((u) => new RegExp(`${kind}-${n}ml`, "i").test(u) || new RegExp(`${kind}-[\\w-]*?${n}ml`, "i").test(u));
        if (hit && !imgs.some((i) => i.src === hit)) imgs.push({ src: hit, optionValue: multi ? sizeLabel(s) : null });
      }
    }
    const named = imgs.length > 0;
    if (named) {
      // shared editorial shots (the named ones say what they are)
      for (const u of files) if (!imgs.some((i) => i.src === u) && !/(main|key-notes)/i.test(u)) imgs.push({ src: u, optionValue: null });
    } else if (multi && files.length >= sizes.length * 2) {
      // Unnamed photos follow the same order as the named ones: bottle + notes card per size
      // (50 ml first, then the others smallest first), then a comparison card (skipped),
      // then editorial shots.
      const order = [...sizes].sort((a, b) => (ml(a[0]) === 50 ? -1 : ml(b[0]) === 50 ? 1 : ml(a[0]) - ml(b[0])));
      order.forEach(([s], k) => {
        imgs.push({ src: files[2 * k], optionValue: sizeLabel(s) }, { src: files[2 * k + 1], optionValue: sizeLabel(s) });
      });
      for (const u of files.slice(order.length * 2 + 1, order.length * 2 + 3)) imgs.push({ src: u, optionValue: null });
      // show the sizes in the gallery smallest first
      imgs.sort((x, y) => ml(x.optionValue ?? "999") - ml(y.optionValue ?? "999"));
    } else {
      for (const u of files.slice(0, 4)) imgs.push({ src: u, optionValue: null });
    }
    const prices = sizes.map((v) => EGP(v[1]));
    return {
      name: p.t.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bMl\b/g, "ml"),
      slug: `siwa-${slugify(p.h || p.t)}`,
      description: clean(p.body),
      optionName: "Size",
      option2Name: null,
      sizeGuide: null,
      price: Math.min(...prices),
      compareAt: null, // offers are set in the dashboard
      featured: false,
      variants: sizes.map(([s, price, , ok]) => ({ name: sizeLabel(s), option2: null, price: EGP(price), stock: ok ? STOCK_WHEN_AVAILABLE : 0 })),
      images: imgs.slice(0, 9),
    };
  });
}

/* ───────────────────────── Maison Abdulrahman (perfumes) ───────────────────────── */

/* Their store lists the 10 ml of a scent as its own product; here each scent is one product
   with all its sizes. "Roh 10ML" is the sample of "Rooh". Bundles are left out (seasonal). */
const MA_ALIAS: Record<string, string> = { roh: "rooh" };
const maBase = (t: string) => t.replace(/\s*10\s*ml$/i, "").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\s+/g, " ").trim();
const maKey = (t: string) => { const k = maBase(t).toLowerCase(); return MA_ALIAS[k] ?? k; };
const maName = (t: string) => {
  const b = maBase(t);
  // ALL-CAPS titles read better in title case; mixed-case names stay as the brand wrote them
  const fixed = b === b.toUpperCase() ? b.toLowerCase().replace(/(^|[\s(-])(\p{L})/gu, (_, a, c) => a + c.toUpperCase()) : b;
  return fixed.charAt(0).toUpperCase() + fixed.slice(1);
};

function planMaison(raw: Raw[]): Planned[] {
  const groups = new Map<string, Raw[]>();
  for (const p of raw) {
    if (p.v.length === 1 && /default title/i.test(p.v[0][0])) continue; // bundles
    const k = maKey(p.t);
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  const out: Planned[] = [];
  for (const list of groups.values()) {
    // the full-size listing first: it has the scent's own photos and story
    const main = list.find((p) => !/10\s*ml$/i.test(p.t)) ?? list[0];
    const ordered = [main, ...list.filter((p) => p !== main)];
    const sizes = new Map<number, { price: number; ok: boolean }>();
    for (const p of ordered) for (const [title, price, , ok] of p.v) if (!sizes.has(ml(title))) sizes.set(ml(title), { price: EGP(price), ok });
    const sorted = [...sizes.entries()].sort((a, b) => a[0] - b[0]);
    const multi = sorted.length > 1;
    const images: Planned["images"] = [];
    // their own shots only: the bottle, the notes card and the portrait. The "Inspiration" card and the
    // unnamed comparison shots put another house's bottle next to theirs, so they stay out.
    const named = main.img.filter((u) => /MA-(Bottle|Notes|Portrait|Profile)-/i.test(u));
    const own = named.length ? named : main.img.filter((u) => !/inspiration/i.test(u) && !/\.jpe?g$/i.test(u)).slice(0, 2);
    for (const u of own.slice(0, 3)) images.push({ src: u, optionValue: null });
    // the 10 ml vial, tied to that size
    for (const p of ordered.filter((p) => p !== main)) {
      const vial = p.img.find((u) => /10\s*-?ml/i.test(u) && !/atomizer/i.test(u)) ?? p.img[0];
      if (vial && !images.some((i) => i.src === vial)) images.push({ src: vial, optionValue: multi ? "10 ml" : null });
    }
    const prices = sorted.map(([, v]) => v.price);
    out.push({
      name: maName(main.t),
      slug: `maison-${slugify(maBase(main.t))}`,
      description: clean(main.body || list.find((p) => p.body)?.body || ""),
      optionName: "Size",
      option2Name: null,
      sizeGuide: null,
      price: Math.min(...prices),
      compareAt: null, // offers are set in the dashboard
      featured: ordered.some((p) => p.tags.includes("Best seller")),
      variants: sorted.map(([n, v]) => ({ name: `${n} ml`, option2: null, price: v.price, stock: v.ok ? STOCK_WHEN_AVAILABLE : 0 })),
      images: images.slice(0, 6),
    });
  }
  return out;
}

/* ───────────────────────── brands ───────────────────────── */

const BRANDS = [
  {
    key: "vengeance",
    name: "Vengeance",
    description: "Gym and streetwear built for the grind.",
    accent: "#B3202A",
    category: "gymwear",
    logo: "https://cdn.shopify.com/s/files/1/0950/1632/1320/files/Artboard_17_copy.png",
    cover: "https://cdn.shopify.com/s/files/1/0950/1632/1320/files/ChatGPT_Image_Dec_9_2026_08_20_34_PM-2.png",
    plan: planVengeance,
  },
  {
    key: "siwa",
    name: "Siwa Fragrances",
    description: "Long-lasting extrait de parfum for every day, nights out and special moments.",
    accent: "#8C6E58",
    category: "perfumes",
    logo: "https://siwafragrances.com/cdn/shop/t/6/assets/siwa-logo-black.png",
    cover: null as string | null, // first editorial shot of the first perfume
    plan: planSiwa,
  },
  {
    key: "maison",
    name: "Maison Abdulrahman",
    description: "Extrait de parfum, made to obsess.",
    accent: "#10113A",
    category: "perfumes",
    logo: "https://maisonabdulrahman.com/cdn/shop/files/WhatsApp_Image_2026-06-29_at_10.04.49_PM.jpg",
    logoOnSolid: true, // their crest comes on a navy square; the strip and white tiles want the crest alone
    cover: "https://maisonabdulrahman.com/cdn/shop/files/Creamy-Sun-New-Release-White.webp",
    plan: planMaison,
  },
];

/* A logo delivered on a flat background colour (taken from the top-left pixel) becomes the same mark on
   transparent: each pixel's alpha is how far it sits from that colour, and the colour is un-mixed from
   the edges so they keep the mark's own colour. Then the empty border is trimmed. */
async function dropSolidBackground(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bg = [data[0], data[1], data[2]];
  let span = 0;
  for (let i = 0; i < data.length; i += 4) span = Math.max(span, Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]));
  for (let i = 0; i < data.length; i += 4) {
    const d = Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]);
    const a = Math.max(0, Math.min(1, (d / span - 0.12) / 0.6));
    for (let c = 0; c < 3; c++) data[i + c] = a > 0 ? Math.max(0, Math.min(255, Math.round(bg[c] + (data[i + c] - bg[c]) / Math.max(a, 0.35)))) : 0;
    data[i + 3] = Math.round(a * 255);
  }
  return sharp(data, { raw: info }).trim({ threshold: 1 }).png().toBuffer();
}

const cache = path.join(process.cwd(), ".data", "import-cache");
async function download(url: string): Promise<Buffer> {
  fs.mkdirSync(cache, { recursive: true });
  const file = path.join(cache, url.replace(/^https?:\/\//, "").replace(/[^\w.-]+/g, "_").slice(-180));
  if (fs.existsSync(file)) return fs.readFileSync(file);
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (VYBECAI catalog import)" } });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(file, buf);
      return buf;
    } catch (e) {
      if (attempt >= 3) throw e;
      await new Promise((res) => setTimeout(res, 800 * attempt));
    }
  }
}

async function pool<T>(items: T[], n: number, fn: (t: T, i: number) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (next < items.length) { const i = next++; await fn(items[i], i); } }));
}

/* ───────────────────────── brand sections ───────────────────────── */

/* Siwa: by who the scent is for (from the store's own "Audience" tags).
   Vengeance: by garment type. The owner can rename or change these in the dashboard. */
const SECTIONS: Record<string, { names: string[]; pick: (p: { slug: string; name: string }, raw: Raw[]) => string | null }> = {
  siwa: {
    names: ["Women", "Men", "Unisex"],
    pick: (p, raw) => {
      const r = raw.find((x) => `siwa-${slugify(x.h || x.t)}` === p.slug);
      const a = r?.tags.find((t) => /^Audience:/i.test(t))?.split(":")[1]?.trim();
      return a && ["Women", "Men", "Unisex"].includes(a) ? a : null;
    },
  },
  maison: {
    names: ["Women", "Men", "Unisex"],
    pick: (p, raw) => {
      const hit = raw.filter((x) => `maison-${slugify(maBase(x.t))}` === p.slug || maKey(x.t) === maKey(p.name));
      const a = hit.flatMap((x) => x.tags).find((t) => /^Audience:/i.test(t))?.split(":")[1]?.trim();
      return a && ["Women", "Men", "Unisex"].includes(a) ? a : null;
    },
  },
  vengeance: {
    names: ["Pump covers", "Compression", "Cut-offs"],
    pick: (p) => (/pump cover/i.test(p.name) ? "Pump covers" : /compression/i.test(p.name) ? "Compression" : /cut-off/i.test(p.name) ? "Cut-offs" : null),
  },
};

async function assignSections() {
  for (const b of BRANDS) {
    const conf = SECTIONS[b.key];
    const brand = await db.query.brands.findFirst({ where: eq(schema.brands.slug, slugify(b.name)), with: { products: true, collections: true } });
    if (!conf || !brand) continue;
    if (brand.collections.length) { console.log(`• ${b.name} already has sections; left as they are`); continue; }
    const raw: Raw[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "brands", `${b.key}.raw.json`), "utf8")).products;
    const made = await db
      .insert(schema.collections)
      .values(conf.names.map((name, i) => ({ brandId: brand.id, name, slug: slugify(name), sortOrder: i })))
      .returning();
    const counts: Record<string, number> = {};
    for (const p of brand.products) {
      const name = conf.pick(p, raw);
      const c = made.find((m) => m.name === name);
      if (!c) continue;
      await db.update(schema.products).set({ collectionId: c.id }).where(eq(schema.products.id, p.id));
      counts[c.name] = (counts[c.name] ?? 0) + 1;
    }
    console.log(`✓ ${b.name} sections: ${Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(", ")} (of ${brand.products.length})`);
  }
}

async function main() {
  if (args.has("--sections")) {
    await assignSections();
    process.exit(0);
  }
  if (args.has("--dry")) {
    for (const b of BRANDS) {
      const plan = b.plan(JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "brands", `${b.key}.raw.json`), "utf8")).products);
      console.log(`== ${b.name}: ${plan.length} products, ${plan.reduce((a, p) => a + p.images.length, 0)} photos`);
      for (const p of plan) console.log(`  ${p.name} [${p.slug}] EGP ${p.price / 100}${p.compareAt ? ` (was ${p.compareAt / 100})` : ""} · ${[...new Set(p.variants.map((v) => v.name))].join("/")}${p.option2Name ? " × " + [...new Set(p.variants.map((v) => v.option2))].join("/") : ""} · in stock ${p.variants.filter((v) => v.stock).length}/${p.variants.length} · photos ${p.images.length} (${p.images.filter((i) => i.optionValue).length} tied)${p.sizeGuide ? " · guide" : ""}`);
    }
    process.exit(0);
  }
  const cats = await db.select().from(schema.categories);
  if (!cats.length) throw new Error("No categories. Run `npm run db:seed -- --launch` first.");
  const catId = (slug: string) => cats.find((c) => c.slug === slug)?.id ?? (() => { throw new Error(`No category ${slug}`); })();

  const only = [...args].find((a) => a.startsWith("--only="))?.slice(7);
  for (const b of BRANDS.filter((x) => !only || x.key === only)) {
    const slug = slugify(b.name);
    const existing = await db.query.brands.findFirst({ where: eq(schema.brands.slug, slug), with: { products: { with: { images: true } } } });
    if (existing) {
      if (!args.has("--replace")) { console.log(`• ${b.name} already imported (use --replace to redo)`); continue; }
      for (const p of existing.products) for (const im of p.images) await deleteImage(im.url);
      await deleteImage(existing.logo); await deleteImage(existing.cover);
      await db.delete(schema.products).where(inArray(schema.products.id, existing.products.map((p) => p.id).concat("-")));
      await db.delete(schema.brands).where(eq(schema.brands.id, existing.id));
    }

    const raw: Raw[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "brands", `${b.key}.raw.json`), "utf8")).products;
    const plan = b.plan(raw);
    const logoFile = await download(b.logo);
    const logo = await storeImage("logoOnSolid" in b && b.logoOnSolid ? await dropSolidBackground(logoFile) : logoFile, "brands", { maxEdge: 800, quality: 90 });
    const coverSrc = b.cover ?? plan.flatMap((p) => p.images).find((i) => /macro-editorial/.test(i.src))?.src ?? plan[0].images[0].src;
    const cover = await storeImage(await download(coverSrc), "brands");
    const [brand] = await db
      .insert(schema.brands)
      .values({ slug, name: b.name, description: b.description, accent: b.accent, logo: logo.url, cover: cover.url })
      .returning();
    await db.insert(schema.brandCategories).values({ brandId: brand.id, categoryId: catId(b.category) });

    let photos = 0, bytes = 0;
    for (const p of plan) {
      const [prod] = await db
        .insert(schema.products)
        .values({
          slug: p.slug, name: p.name, description: p.description, price: p.price, compareAt: p.compareAt,
          brandId: brand.id, categoryId: catId(b.category), optionName: p.optionName, option2Name: p.option2Name,
          sizeGuide: p.sizeGuide, featured: p.featured,
        })
        .returning();
      await db.insert(schema.variants).values(
        p.variants.map((v, i) => ({ productId: prod.id, name: v.name, option2: v.option2, price: v.price === p.price ? null : v.price, stock: v.stock, sortOrder: i })),
      );
      const stored: (typeof schema.productImages.$inferInsert)[] = [];
      await pool(p.images, 6, async (im, i) => {
        try {
          const s = await storeImage(await download(im.src), "products");
          stored[i] = { productId: prod.id, url: s.url, width: s.width, height: s.height, optionValue: im.optionValue, sortOrder: i };
          photos++; bytes += s.bytes;
        } catch (e) {
          console.warn(`  ! skipped a photo of ${p.name}: ${(e as Error).message}`);
        }
      });
      const rows = stored.filter(Boolean);
      if (rows.length) await db.insert(schema.productImages).values(rows);
      process.stdout.write(`  ✓ ${p.name} · ${p.variants.length} options · ${rows.length} photos\n`);
    }
    console.log(`✓ ${b.name}: ${plan.length} products, ${photos} photos (avg ${Math.round(bytes / Math.max(photos, 1) / 1024)} KB)`);
  }
  await assignSections();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
