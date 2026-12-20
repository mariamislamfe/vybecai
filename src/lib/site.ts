/**
 * The site's public address, for links in emails, the sitemap and share previews.
 * SITE_URL wins (set it once the domain is live); on Vercel the production address is the fallback.
 */
export function siteUrl(): string {
  const fromEnv = process.env.SITE_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
