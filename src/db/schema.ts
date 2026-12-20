import { relations } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* All money is stored as integer piasters (1 EGP = 100). Never floats. */

export type SizeGuide = {
  /* column headings, e.g. ["Chest (cm)", "Length (cm)"] */
  fields: string[];
  /* one row per size; maxKg = heaviest body weight this size is meant for */
  rows: { size: string; values: string[]; maxKg: number | null }[];
  note: string;
};

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const categories = pgTable("categories", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  image: text("image"),
  /* the colour of this category's bag on the home page (#rrggbb); null = the VYBECAI default */
  color: text("color"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const brands = pgTable("brands", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  logo: text("logo"),
  cover: text("cover"),
  /* the brand's own theme inside VYBECAI */
  accent: text("accent").notNull().default("#474329"),
  /* VYBECAI's cut, in basis points (1500 = 15%) */
  commissionBps: integer("commission_bps").notNull().default(1500),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const brandCategories = pgTable(
  "brand_categories",
  {
    brandId: text("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.brandId, t.categoryId] })],
);

/* Sections inside one brand, chosen by the owner (e.g. Women / Men / Unisex, or
   Pump covers / Compression). Shoppers filter a brand's page by them. */
export const collections = pgTable(
  "collections",
  {
    id: id(),
    brandId: text("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("collections_brand_slug_idx").on(t.brandId, t.slug)],
);

export const products = pgTable(
  "products",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    price: integer("price").notNull(),
    compareAt: integer("compare_at"),
    brandId: text("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    /* the brand section it sits in; null = only under "All" */
    collectionId: text("collection_id").references(() => collections.id, { onDelete: "set null" }),
    /* label of the first option, e.g. "Colour", "Size", "Volume" */
    optionName: text("option_name").notNull().default("Size"),
    /* optional second option, e.g. "Size" when the first is "Colour" */
    option2Name: text("option2_name"),
    /* measurements per size, and the weight each size fits (for "find my size") */
    sizeGuide: jsonb("size_guide").$type<SizeGuide>(),
    active: boolean("active").notNull().default(true),
    featured: boolean("featured").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("products_brand_idx").on(t.brandId), index("products_category_idx").on(t.categoryId)],
);

export const productImages = pgTable(
  "product_images",
  {
    id: id(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    /* the first-option value this photo shows (e.g. the colour); null = shown for all */
    optionValue: text("option_value"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId)],
);

export const variants = pgTable(
  "variants",
  {
    id: id(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /* value of the first option (e.g. "Black" or "M") */
    name: text("name").notNull(),
    /* value of the second option, when the product has one (e.g. "M") */
    option2: text("option2"),
    /* overrides the product price when set */
    price: integer("price"),
    stock: integer("stock").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("variants_product_idx").on(t.productId)],
);

/* Dashboard users: OWNER (VYBECAI team) or BRAND_ADMIN (notifications only) */
export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["OWNER", "BRAND_ADMIN"] }).notNull(),
  brandId: text("brand_id").references(() => brands.id, { onDelete: "cascade" }),
  /* bumped on password change: signs out every other session */
  tokenVersion: integer("token_version").notNull().default(0),
  createdAt: createdAt(),
});

/* Shoppers who chose to make an account. Guests never appear here. */
export const customers = pgTable("customers", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  passwordHash: text("password_hash").notNull(),
  governorate: text("governorate").notNull().default(""),
  city: text("city").notNull().default(""),
  address: text("address").notNull().default(""),
  tokenVersion: integer("token_version").notNull().default(0),
  createdAt: createdAt(),
});

export const ORDER_STATUSES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["UNPAID", "PAID", "FAILED", "REFUNDED"] as const;

export const orders = pgTable(
  "orders",
  {
    id: id(),
    number: text("number").notNull().unique(),
    /* sent by the browser once per checkout attempt; a retry or double click reuses it */
    idempotencyKey: text("idempotency_key").notNull(),
    /* lets a guest open their own confirmation page, and nobody else's */
    accessToken: text("access_token").notNull(),
    customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    governorate: text("governorate").notNull(),
    city: text("city").notNull(),
    address: text("address").notNull(),
    notes: text("notes"),
    subtotal: integer("subtotal").notNull(),
    shipping: integer("shipping").notNull(),
    /* money off from a discount code (piasters), and which code it was */
    discount: integer("discount").notNull().default(0),
    couponCode: text("coupon_code"),
    total: integer("total").notNull(),
    commission: integer("commission").notNull(),
    paymentMethod: text("payment_method").notNull().default("COD"),
    /* ready for payment gateways: UNPAID → PAID (or FAILED / REFUNDED); a cash order is
       PAID when the courier hands over the money */
    paymentStatus: text("payment_status", { enum: PAYMENT_STATUSES }).notNull().default("UNPAID"),
    /* the gateway's own reference for the payment, once one is connected */
    paymentRef: text("payment_ref"),
    /* ready for shipping companies: who carries it and their tracking number */
    courier: text("courier"),
    trackingNumber: text("tracking_number"),
    status: text("status", { enum: ORDER_STATUSES }).notNull().default("PENDING"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("orders_idempotency_idx").on(t.idempotencyKey),
    index("orders_created_idx").on(t.createdAt),
    index("orders_customer_idx").on(t.customerId),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: id(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    variantId: text("variant_id").references(() => variants.id, { onDelete: "set null" }),
    /* kept even if the brand is removed later, so the books still add up */
    brandId: text("brand_id").references(() => brands.id, { onDelete: "set null" }),
    brandName: text("brand_name").notNull(),
    categoryId: text("category_id").references(() => categories.id, { onDelete: "set null" }),
    categoryName: text("category_name").notNull(),
    productName: text("product_name").notNull(),
    variantName: text("variant_name").notNull(),
    image: text("image"),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotal: integer("line_total").notNull(),
    commission: integer("commission").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId), index("order_items_brand_idx").on(t.brandId)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => orders.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    read: boolean("read").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.read)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});

/* Raw bytes. node-postgres hands back a Buffer, PGlite a Uint8Array: callers wrap with Buffer.from. */
const bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (v) => Buffer.from(v),
});

/* Uploaded photos (already WebP, ≤ 200 KB) live in the database, so they survive on hosts
 * with no lasting disk (Vercel). `path` is what follows /uploads/, e.g. "products/<uuid>.webp". */
export const media = pgTable("media", {
  path: text("path").primaryKey(),
  data: bytea("data").notNull(),
  mime: text("mime").notNull().default("image/webp"),
  bytes: integer("bytes").notNull(),
  createdAt: createdAt(),
});

/* Request limits shared by every server instance (fixed window per key). */
export const COUPON_KINDS = ["PERCENT", "FIXED", "FREE_SHIPPING"] as const;
export type CouponKind = (typeof COUPON_KINDS)[number];

/* Discount codes, made in the dashboard. Checked and applied on the server only. */
export const coupons = pgTable("coupons", {
  id: id(),
  /* stored in capitals; customers can type it in any case */
  code: text("code").notNull().unique(),
  kind: text("kind", { enum: COUPON_KINDS }).notNull(),
  /* PERCENT: 1–90 · FIXED: piasters off · FREE_SHIPPING: unused (0) */
  value: integer("value").notNull().default(0),
  /* the bag must reach this before the code works (piasters, 0 = any) */
  minSubtotal: integer("min_subtotal").notNull().default(0),
  /* how many orders may use it in all (null = no limit) */
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export const counters = pgTable("counters", {
  name: text("name").primaryKey(),
  value: integer("value").notNull().default(0),
});

/* Relations */
export const categoriesRelations = relations(categories, ({ many }) => ({
  brandCategories: many(brandCategories),
  products: many(products),
}));
export const brandsRelations = relations(brands, ({ many }) => ({
  brandCategories: many(brandCategories),
  products: many(products),
  admins: many(users),
  collections: many(collections),
}));
export const collectionsRelations = relations(collections, ({ one, many }) => ({
  brand: one(brands, { fields: [collections.brandId], references: [brands.id] }),
  products: many(products),
}));
export const brandCategoriesRelations = relations(brandCategories, ({ one }) => ({
  brand: one(brands, { fields: [brandCategories.brandId], references: [brands.id] }),
  category: one(categories, { fields: [brandCategories.categoryId], references: [categories.id] }),
}));
export const productsRelations = relations(products, ({ one, many }) => ({
  brand: one(brands, { fields: [products.brandId], references: [brands.id] }),
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  collection: one(collections, { fields: [products.collectionId], references: [collections.id] }),
  images: many(productImages),
  variants: many(variants),
}));
export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}));
export const variantsRelations = relations(variants, ({ one }) => ({
  product: one(products, { fields: [variants.productId], references: [products.id] }),
}));
export const usersRelations = relations(users, ({ one, many }) => ({
  brand: one(brands, { fields: [users.brandId], references: [brands.id] }),
  notifications: many(notifications),
}));
export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  items: many(orderItems),
}));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
}));
export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
  order: one(orders, { fields: [notifications.orderId], references: [orders.id] }),
}));

