# VYBECAI

A multi-brand marketplace for Egyptian local brands. Shoppers browse by category
(Perfumes, Streetwear, Gymwear, Supplements), pick a brand inside that category, and
everything they choose, from any brand, goes into one bag and one checkout.

- **Storefront**: `/`, `/c/[category]`, `/b/[brand]`, `/p/[product]`, `/cart`, `/checkout`,
  `/order/[number]`, `/search`, and an optional `/account` (guests can always check out).
- **Owner dashboard** (`/admin`): sales and VYBECAI earnings per brand, top and lowest brand,
  sales by category, orders and their status, products, brands (with their commission and
  brand admins), categories, customers, notifications, store settings, tracking pixels and
  password.
- **Brand admins** (`/admin`, role `BRAND_ADMIN`): see only their own brand's order lines and get
  a notification (and an email, if SMTP is set) for every order that includes their products.
  Owners are notified of every order.

Next.js 16 (App Router) · React 19 · Tailwind 4 · Drizzle ORM · Postgres (PGlite locally).

## Run it locally

```bash
npm install
npm run db:migrate
npm run db:seed -- --demo-orders   # demo brands, products and a month of orders
npm run dev                        # http://localhost:3000
```

The seed writes the dashboard logins to `.data/dev-credentials.txt` (git-ignored). The local
database lives in `.data/pglite`. Stop the dev server before running a script against it:
two processes must never open it at the same time.

`npm run db:seed -- --force` wipes and reseeds.

## Go live

Live now: **Vercel** (this repo, root folder) + **Neon** Postgres (project `vybecai`, US East — same
region as Vercel's functions). Photos are stored in the database (`media` table), so no disk is needed.

On Vercel → Settings → Environment Variables (Production), then redeploy:
`DATABASE_URL` (Neon's **-pooler** connection string), `SESSION_SECRET` (32+ random characters),
`SITE_URL`, and SMTP if you want order emails. Uploads larger than ~3.5 MB are shrunk in the browser
first, because Vercel refuses request bodies over 4.5 MB.

To copy the local catalogue to a fresh server database: `DATABASE_URL=<server> npm run db:migrate`,
then `TARGET_DATABASE_URL=<server> npx tsx scripts/copy-to-remote.ts` (catalogue, photos, dashboard
accounts and settings; never orders or customers).

Any other host:

1. Create a Postgres database and set the variables from `.env.example` on the host:
   `DATABASE_URL`, `SESSION_SECRET` (the server refuses to start without it), `SITE_URL`,
   and SMTP if you want order emails.
2. `npm ci && npm run db:migrate`
3. `SEED_ADMIN_EMAIL=owner@… npm run db:seed -- --launch` creates the four categories, the store
   settings and the owner login only (no demo data). The password is written to
   `.data/owner-login.txt`: sign in, change it under **Settings → Password**, delete the file.
4. `npm run build && npm start` behind HTTPS. Put it behind a proxy that sets `X-Forwarded-For`
   (rate limits are per client IP).
5. In the dashboard: add each brand (logo, cover, colour, commission, categories), add its brand
   admin, then add the products. Add the Meta / TikTok pixel IDs under **Settings** when ready.

## How money works

- Prices are stored in piasters (integers). The browser never sends prices: the bag, the checkout
  totals and the order are all recomputed on the server from the database.
- Delivery: a flat fee with a free-delivery threshold, set in **Settings**. Payment is cash on
  delivery.
- Each brand has a commission %. The dashboard's "VYBECAI earnings" is the sum of commission on
  every non-cancelled order line. Cancelling an order puts its stock back.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```
