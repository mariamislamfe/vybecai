import { ImageResponse } from "next/og";
import { getBrand } from "@/lib/catalog";
import { INK, OG_SIZE, Wordmark, ogAssets, ogFonts, uploadAsPng } from "@/og/shared";

export const alt = "A brand on VYBECAI";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

/* A brand's link preview: its logo on white, its accent colour, "on VYBECAI". */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ anton, cai }, b] = await Promise.all([ogAssets(), getBrand(slug)]);
  const accent = b?.accent || INK;
  const logo = await uploadAsPng(b?.logo, 560);
  const name = b?.name ?? "VYBECAI";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: accent, padding: 36, fontFamily: "Anton" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#ffffff", borderRadius: 28, color: INK, position: "relative" }}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- drawn by the preview renderer, not a page
            <img src={logo} alt="" style={{ maxWidth: 560, maxHeight: 300, objectFit: "contain" }} />
          ) : (
            <span style={{ fontSize: name.length > 12 ? 110 : 150, lineHeight: 1 }}>{name.toUpperCase()}</span>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 44 }}>
            <span style={{ fontSize: 26, letterSpacing: 7, color: "#6f6b58" }}>NOW ON</span>
            <Wordmark size={44} cai={cai} />
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: ogFonts(anton) },
  );
}
