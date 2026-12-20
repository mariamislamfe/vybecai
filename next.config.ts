import path from "node:path";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  /* A store is request-time everywhere (bag, stock, sessions); the previous caching model fits it. */
  cacheComponents: false,
  serverExternalPackages: ["@electric-sql/pglite", "sharp"],
  /* the font and logo the link-preview pictures are drawn with */
  outputFileTracingIncludes: { "/**/opengraph-image*": ["./src/og/*.ttf", "./src/og/*.png"] },
  images: {
    formats: ["image/avif", "image/webp"],
    localPatterns: [
      { pathname: "/uploads/**", search: "" },
      { pathname: "/brand/**", search: "" },
    ],
    deviceSizes: [360, 480, 640, 828, 1080, 1280, 1600, 2000],
    imageSizes: [64, 96, 128, 200, 256, 320],
  },
  experimental: {
    serverActions: { bodySizeLimit: "14mb" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  turbopack: {
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
