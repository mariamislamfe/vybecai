/*
 * Development seed: categories, demo brands with their own themes, products with
 * placeholder photos, a dashboard owner and one brand admin, and (with --demo-orders)
 * a month of sample orders so the dashboard has numbers to show.
 *
 * Usage:  npm run db:seed            (catalog + users)
 *         npm run db:seed -- --demo-orders
 *         SEED_ADMIN_EMAIL=you@brand.com npm run db:seed -- --launch
 *             (real launch: the 4 categories, store settings and the owner login only;
 *              no demo brands, products or orders)
 * Refuses to run against a database that already has categories, unless --force.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import bcrypt from "bcryptjs";
import { db, schema } from "../src/db";
import { storeImage } from "../src/lib/images";
import { productSvg, logoSvg, coverSvg, type Shape } from "./placeholders";

const args = new Set(process.argv.slice(2));
const EGP = (n: number) => Math.round(n * 100);
const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function svgToStored(svg: string, folder: "products" | "brands" | "categories", maxEdge?: number) {
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return storeImage(png, folder, { maxEdge, quality: 82 });
}

const CATEGORIES = [
  { slug: "perfumes", name: "Perfumes", tagline: "Signature scents from local perfumers" },
  { slug: "streetwear", name: "Streetwear", tagline: "Hoodies, tees, cargos and jackets" },
  { slug: "gymwear", name: "Gymwear", tagline: "Built to move, made to be seen" },
  { slug: "supplements", name: "Supplements", tagline: "Fuel for every session" },
];

type P = { name: string; shape: Shape; color: string; price: number; compareAt?: number; option: string; variants: [string, number | null, number][]; description: string; featured?: boolean };
type B = { name: string; accent: string; categories: string[]; commission: number; description: string; products: (P & { category: string })[] };

const sizes = (stock: number[]): [string, number | null, number][] => ["S", "M", "L", "XL"].map((s, i) => [s, null, stock[i] ?? 0]);

const BRANDS: B[] = [
  {
    name: "Oud Atelier", accent: "#6B4A2B", categories: ["perfumes"], commission: 18,
    description: "Small-batch oud blends, aged and bottled in Cairo.",
    products: [
      { category: "perfumes", name: "Smoked Oud", shape: "bottle", color: "#8C5A33", price: 1850, option: "Volume", variants: [["50 ml", null, 14], ["100 ml", 2950, 9]], description: "Smoky agarwood over saffron and leather. Long-lasting, best for evenings.", featured: true },
      { category: "perfumes", name: "Amber Nights", shape: "flacon", color: "#B07A3B", price: 1650, option: "Volume", variants: [["50 ml", null, 20], ["100 ml", 2600, 6]], description: "Warm amber, vanilla and a touch of rose." },
      { category: "perfumes", name: "White Musk", shape: "bottle", color: "#C9B8A6", price: 1200, option: "Volume", variants: [["50 ml", null, 25], ["100 ml", 1900, 12]], description: "Clean musk with soft florals. An everyday scent." },
    ],
  },
  {
    name: "Musk & Mist", accent: "#7A6A9E", categories: ["perfumes"], commission: 15,
    description: "Fresh, modern fragrances for every day.",
    products: [
      { category: "perfumes", name: "Sea Salt", shape: "flacon", color: "#6E8FB0", price: 1350, option: "Volume", variants: [["50 ml", null, 18], ["100 ml", 2100, 10]], description: "Marine accord, sage and driftwood.", featured: true },
      { category: "perfumes", name: "Iris Powder", shape: "bottle", color: "#9C8BC4", price: 1450, option: "Volume", variants: [["50 ml", null, 0], ["100 ml", 2250, 4]], description: "Powdery iris and violet over cedar." },
    ],
  },
  {
    name: "Noir Nomad", accent: "#1E1E1E", categories: ["streetwear"], commission: 15,
    description: "Heavyweight basics in black and bone.",
    products: [
      { category: "streetwear", name: "Heavyweight Hoodie", shape: "hoodie", color: "#2A2A2A", price: 1450, compareAt: 1700, option: "Size", variants: sizes([6, 12, 10, 4]), description: "480 gsm brushed fleece, boxy fit, double-layer hood.", featured: true },
      { category: "streetwear", name: "Boxy Tee", shape: "tee", color: "#E9E2D6", price: 650, option: "Size", variants: sizes([15, 20, 18, 9]), description: "240 gsm cotton, dropped shoulder, ribbed neck." },
      { category: "streetwear", name: "Utility Cargo", shape: "cargo", color: "#3B3B36", price: 1250, option: "Size", variants: sizes([5, 9, 7, 3]), description: "Ripstop cargo pants with six pockets and adjustable hem." },
    ],
  },
  {
    name: "Sand & Steel", accent: "#8A7A5C", categories: ["streetwear"], commission: 15,
    description: "Earth tones and workwear cuts.",
    products: [
      { category: "streetwear", name: "Desert Jacket", shape: "jacket", color: "#A08B64", price: 2200, option: "Size", variants: sizes([3, 6, 6, 2]), description: "Canvas work jacket with corduroy collar.", featured: true },
      { category: "streetwear", name: "Washed Hoodie", shape: "hoodie", color: "#B8A98A", price: 1350, option: "Size", variants: sizes([8, 10, 9, 5]), description: "Garment-dyed and stone-washed for a lived-in feel." },
      { category: "streetwear", name: "Pocket Tee", shape: "tee", color: "#6F6A4F", price: 600, option: "Size", variants: sizes([10, 14, 12, 6]), description: "Olive tee with a chest pocket." },
    ],
  },
  {
    name: "Loose Threads", accent: "#C2532F", categories: ["streetwear"], commission: 12,
    description: "Loud colour, relaxed fits.",
    products: [
      { category: "streetwear", name: "Signal Hoodie", shape: "hoodie", color: "#C2532F", price: 1300, option: "Size", variants: sizes([4, 8, 8, 4]), description: "Burnt-orange fleece hoodie with puff print." },
      { category: "streetwear", name: "Wide Cargo", shape: "cargo", color: "#E0D3BE", price: 1150, option: "Size", variants: sizes([6, 8, 6, 2]), description: "Wide-leg cargo in cream twill." },
    ],
  },
  {
    name: "Ironline", accent: "#2E4A3F", categories: ["gymwear", "streetwear"], commission: 15,
    description: "Training gear that holds up and looks right outside the gym.",
    products: [
      { category: "gymwear", name: "Sculpt Leggings", shape: "leggings", color: "#2E4A3F", price: 950, option: "Size", variants: sizes([10, 14, 10, 5]), description: "Squat-proof, high-waisted, with a hidden pocket.", featured: true },
      { category: "gymwear", name: "Lift Tank", shape: "tank", color: "#1F2B26", price: 550, option: "Size", variants: sizes([12, 16, 12, 6]), description: "Breathable racer tank with dropped armholes." },
      { category: "streetwear", name: "Rest Day Hoodie", shape: "hoodie", color: "#4E6B5F", price: 1250, option: "Size", variants: sizes([5, 7, 7, 3]), description: "Soft loopback hoodie for off days." },
    ],
  },
  {
    name: "Pulse Athletics", accent: "#2F5FD0", categories: ["gymwear"], commission: 15,
    description: "Performance fabrics for high-intensity training.",
    products: [
      { category: "gymwear", name: "Dry-Fit Tee", shape: "tee", color: "#2F5FD0", price: 500, option: "Size", variants: sizes([20, 25, 20, 10]), description: "Quick-dry training tee with flat seams." },
      { category: "gymwear", name: "Seamless Leggings", shape: "leggings", color: "#1B2D5A", price: 1050, option: "Size", variants: sizes([8, 10, 6, 0]), description: "Seamless knit with contour shaping." },
      { category: "gymwear", name: "Training Tank", shape: "tank", color: "#D7DEEE", price: 450, option: "Size", variants: sizes([0, 0, 0, 0]), description: "Light mesh tank. Back soon." },
    ],
  },
  {
    name: "Fuel Lab", accent: "#D9772B", categories: ["supplements"], commission: 10,
    description: "Clean, lab-tested sports nutrition.",
    products: [
      { category: "supplements", name: "Whey Isolate", shape: "tub", color: "#D9772B", price: 2400, option: "Flavour", variants: [["Chocolate · 2 lb", null, 30], ["Vanilla · 2 lb", null, 22], ["Chocolate · 5 lb", 5200, 8]], description: "27 g protein per scoop, low sugar, mixes clean.", featured: true },
      { category: "supplements", name: "Pre-Workout", shape: "pouch", color: "#8E3B1F", price: 1100, option: "Flavour", variants: [["Blue Razz", null, 15], ["Mango", null, 12]], description: "Caffeine, beta-alanine and citrulline for focus and pump." },
      { category: "supplements", name: "Shaker 700 ml", shape: "shaker", color: "#D9772B", price: 250, option: "Colour", variants: [["Orange", null, 40], ["Black", null, 35]], description: "Leak-proof shaker with mixing ball." },
    ],
  },
  {
    name: "Pure Gains", accent: "#3D7A5B", categories: ["supplements"], commission: 10,
    description: "Essentials: creatine, protein, recovery.",
    products: [
      { category: "supplements", name: "Creatine Monohydrate", shape: "tub", color: "#3D7A5B", price: 900, option: "Size", variants: [["300 g", null, 40], ["500 g", 1350, 20]], description: "Pure micronised creatine. Unflavoured." },
      { category: "supplements", name: "Recovery Blend", shape: "pouch", color: "#6FA585", price: 1050, option: "Flavour", variants: [["Lemon", null, 18], ["Berry", null, 14]], description: "BCAAs, electrolytes and glutamine." },
    ],
  },
];

const launch = args.has("--launch");

async function main() {
  if (launch && !process.env.SEED_ADMIN_EMAIL) {
    console.error("--launch needs SEED_ADMIN_EMAIL (the owner's real email).");
    process.exit(1);
  }
  const existing = await db.select().from(schema.categories).limit(1);
  if (existing.length && !args.has("--force")) {
    console.log("Database already has data; run with --force to wipe and reseed.");
    process.exit(0);
  }
  if (existing.length) {
    for (const t of [schema.notifications, schema.orderItems, schema.orders, schema.users, schema.customers, schema.variants, schema.productImages, schema.products, schema.brandCategories, schema.brands, schema.categories, schema.settings, schema.counters]) {
      await db.delete(t);
    }
  }

  await db.insert(schema.settings).values([
    { key: "store", value: { shippingFee: EGP(60), freeShippingOver: 0, notifyEmails: [] } },
    { key: "pixels", value: { meta: [], tiktok: [] } },
  ]);
  await db.insert(schema.counters).values({ name: "order", value: 1000 });

  const catIds: Record<string, string> = {};
  for (const [i, c] of CATEGORIES.entries()) {
    const [row] = await db.insert(schema.categories).values({ ...c, sortOrder: i }).returning();
    catIds[c.slug] = row.id;
  }

  const brandIds: Record<string, string> = {};
  for (const b of launch ? [] : BRANDS) {
    const logo = await svgToStored(logoSvg(b.name, b.accent), "brands", 600);
    const cover = await svgToStored(coverSvg(b.name, b.accent), "brands");
    const [row] = await db
      .insert(schema.brands)
      .values({ slug: slugify(b.name), name: b.name, description: b.description, accent: b.accent, commissionBps: b.commission * 100, logo: logo.url, cover: cover.url })
      .returning();
    brandIds[b.name] = row.id;
    await db.insert(schema.brandCategories).values(b.categories.map((c) => ({ brandId: row.id, categoryId: catIds[c] })));

    for (const p of b.products) {
      const [prod] = await db
        .insert(schema.products)
        .values({
          slug: `${slugify(b.name)}-${slugify(p.name)}`,
          name: p.name,
          description: p.description,
          price: EGP(p.price),
          compareAt: p.compareAt ? EGP(p.compareAt) : null,
          brandId: row.id,
          categoryId: catIds[p.category],
          optionName: p.option,
          featured: !!p.featured,
        })
        .returning();
      const label = b.name.split(" ")[0].toUpperCase();
      const shots = [p.color, p.color];
      for (const [i, color] of shots.entries()) {
        const img = await svgToStored(productSvg({ shape: p.shape, color, accent: i === 0 ? b.accent : "#9a9a9a", label }), "products");
        await db.insert(schema.productImages).values({ productId: prod.id, url: img.url, width: img.width, height: img.height, sortOrder: i });
      }
      await db.insert(schema.variants).values(p.variants.map(([name, price, stock], i) => ({ productId: prod.id, name, price: price ? EGP(price) : null, stock, sortOrder: i })));
    }
    process.stdout.write(`✓ ${b.name}\n`);
  }

  // dashboard users — random passwords, written to a git-ignored file, never printed
  const ownerPass = crypto.randomBytes(9).toString("base64url");
  const brandPass = crypto.randomBytes(9).toString("base64url");
  const ownerEmail = process.env.SEED_ADMIN_EMAIL || "owner@vybecai.local";
  await db.insert(schema.users).values({ email: ownerEmail, name: "VYBECAI Owner", role: "OWNER", passwordHash: await bcrypt.hash(ownerPass, 12) });
  if (launch) {
    const file = path.join(process.cwd(), ".data", "owner-login.txt");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `Owner dashboard  /admin\n  ${ownerEmail}\n  ${ownerPass}\n\nSign in, change this password under Settings, then delete this file.\n`, { mode: 0o600 });
    console.log(`✓ owner login written to ${file} — change the password after the first sign-in, then delete the file`);
    process.exit(0);
  }
  await db.insert(schema.users).values({ email: "noirnomad@vybecai.local", name: "Noir Nomad", role: "BRAND_ADMIN", brandId: brandIds["Noir Nomad"], passwordHash: await bcrypt.hash(brandPass, 12) });
  const credFile = path.join(process.cwd(), ".data", "dev-credentials.txt");
  fs.mkdirSync(path.dirname(credFile), { recursive: true });
  fs.writeFileSync(
    credFile,
    `Local development logins (generated by the seed; not for production)\n\nOwner dashboard  /admin\n  ${ownerEmail}\n  ${ownerPass}\n\nBrand admin (Noir Nomad)  /admin\n  noirnomad@vybecai.local\n  ${brandPass}\n`,
  );
  console.log(`✓ dashboard logins written to ${credFile}`);

  if (args.has("--demo-orders")) await demoOrders();
  process.exit(0);
}

/* A month of sample orders, so revenue-by-brand and the charts have something to show. */
async function demoOrders() {
  const prods = await db.query.products.findMany({ with: { variants: true, brand: true, category: true, images: true } });
  const govs = ["Cairo", "Giza", "Alexandria", "Dakahlia", "Sharqia", "Red Sea"];
  let counter = 1000;
  const rnd = (n: number) => Math.floor(Math.random() * n);
  for (let i = 0; i < 46; i++) {
    const created = new Date(Date.now() - rnd(30) * 86400000 - rnd(86400000));
    const picks = Array.from({ length: 1 + rnd(3) }, () => prods[rnd(prods.length)]);
    const items = picks.map((p) => {
      const v = p.variants[rnd(p.variants.length)];
      const unit = v.price ?? p.price;
      const qty = 1 + (Math.random() < 0.2 ? 1 : 0);
      const line = unit * qty;
      return { p, v, unit, qty, line, commission: Math.round((line * p.brand.commissionBps) / 10000) };
    });
    const subtotal = items.reduce((s, x) => s + x.line, 0);
    const shipping = subtotal >= EGP(2000) ? 0 : EGP(60);
    const statuses = ["DELIVERED", "DELIVERED", "DELIVERED", "SHIPPED", "CONFIRMED", "PENDING", "CANCELLED"] as const;
    const [o] = await db
      .insert(schema.orders)
      .values({
        number: `VY-${++counter}`,
        idempotencyKey: crypto.randomUUID(),
        accessToken: crypto.randomBytes(16).toString("base64url"),
        name: `Demo Customer ${i + 1}`,
        phone: `010${String(10000000 + rnd(89999999))}`,
        governorate: govs[rnd(govs.length)],
        city: "Demo",
        address: "Sample order (seed data)",
        subtotal,
        shipping,
        total: subtotal + shipping,
        commission: items.reduce((s, x) => s + x.commission, 0),
        status: statuses[rnd(statuses.length)],
        createdAt: created,
      })
      .returning();
    await db.insert(schema.orderItems).values(
      items.map((x) => ({
        orderId: o.id, productId: x.p.id, variantId: x.v.id, brandId: x.p.brandId, brandName: x.p.brand.name,
        categoryId: x.p.categoryId, categoryName: x.p.category.name, productName: x.p.name, variantName: x.v.name,
        image: x.p.images[0]?.url ?? null, unitPrice: x.unit, quantity: x.qty, lineTotal: x.line, commission: x.commission,
      })),
    );
  }
  await db.update(schema.counters).set({ value: counter });
  console.log("✓ 46 demo orders");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
