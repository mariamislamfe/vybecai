import { ImageResponse } from "next/og";
import { INK, OG_SIZE, PINK, Star, Wordmark, ogAssets, ogFonts } from "@/og/shared";

export const alt = "VYBECAI — Egypt's local brands in one bag";
export const size = OG_SIZE;
export const contentType = "image/png";

/* The picture shown when the site's link is shared. */
export default async function Image() {
  const { anton, cai } = await ogAssets();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#ffffff", position: "relative", fontFamily: "Anton", color: INK }}>
        {/* soft brand washes in two corners */}
        <div style={{ position: "absolute", left: -160, top: -200, width: 520, height: 520, borderRadius: 999, background: "#f0e5db", display: "flex" }} />
        <div style={{ position: "absolute", right: -140, bottom: -220, width: 520, height: 520, borderRadius: 999, background: "#fde3f0", display: "flex" }} />
        <div style={{ position: "absolute", left: 96, top: 92, display: "flex" }}><Star size={34} /></div>
        <div style={{ position: "absolute", right: 120, top: 150, display: "flex" }}><Star size={20} color={INK} /></div>
        <div style={{ position: "absolute", right: 86, bottom: 110, display: "flex" }}><Star size={44} /></div>

        <Wordmark size={210} cai={cai} />
        <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 44 }}>
          <div style={{ width: 64, height: 2, background: PINK, display: "flex" }} />
          <span style={{ fontSize: 30, letterSpacing: 9 }}>YOUR WORLD, YOUR VYBE</span>
          <div style={{ width: 64, height: 2, background: PINK, display: "flex" }} />
        </div>
        <span style={{ marginTop: 26, fontSize: 22, letterSpacing: 5, color: "#6f6b58" }}>EGYPT&apos;S LOCAL BRANDS · ONE BAG · CASH ON DELIVERY</span>
      </div>
    ),
    { ...size, fonts: ogFonts(anton) },
  );
}
