import { ImageResponse } from "next/og";
import { lookFor } from "@/components/store/categoryLook";
import { getCategoryWithBrands, getNavCategories } from "@/lib/catalog";
import { OG_SIZE, Star, Wordmark, ogAssets, ogFonts } from "@/og/shared";

export const alt = "A category on VYBECAI";
export const size = OG_SIZE;
export const contentType = "image/png";
// the bag colour and brands are edited in the dashboard: draw it fresh
export const dynamic = "force-dynamic";

/* A category's link preview: its bag colour, its name, and the brands inside. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ anton, cai }, data, nav] = await Promise.all([ogAssets(), getCategoryWithBrands(slug), getNavCategories()]);
  const i = Math.max(0, nav.findIndex((c) => c.slug === slug));
  const look = lookFor(slug, i, data?.category.color);
  const name = data?.category.name ?? "VYBECAI";
  const brands = data?.brands.map((b) => b.name) ?? [];
  const fit = name.length > 12 ? 130 : name.length > 8 ? 170 : 210;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 84px", background: look.bg, color: look.text, fontFamily: "Anton", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 24, letterSpacing: 7 }}>SHOP THE CATEGORY</span>
          <div style={{ display: "flex", background: "#ffffff", borderRadius: 999, padding: "14px 30px 10px" }}>
            <Wordmark size={40} cai={cai} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 18 }}>
            <span style={{ fontSize: fit, lineHeight: 0.9, letterSpacing: -1 }}>{name.toUpperCase()}</span>
            <Star size={40} color={look.cord} />
          </div>
          {brands.length > 0 && (
            <span style={{ marginTop: 28, fontSize: 30, letterSpacing: 4, opacity: 0.85 }}>
              {`${brands.length} BRAND${brands.length === 1 ? "" : "S"} · ${brands.slice(0, 4).join(" · ").toUpperCase()}${brands.length > 4 ? " …" : ""}`}
            </span>
          )}
        </div>
      </div>
    ),
    { ...size, fonts: ogFonts(anton) },
  );
}
