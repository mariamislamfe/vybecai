import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/* Search engines may read the shop; the dashboard, checkout and private pages stay out. */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/checkout", "/cart", "/account", "/order/", "/wishlist", "/search"] },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
