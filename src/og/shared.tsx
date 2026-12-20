import "server-only";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { readImage } from "@/lib/images";

/* Shared pieces for the link-preview pictures (WhatsApp, Instagram, Facebook, Google). */
export const OG_SIZE = { width: 1200, height: 630 };
export const INK = "#24220f";
export const PINK = "#f675b4";

let assets: Promise<{ anton: Buffer; cai: string }> | null = null;
export function ogAssets() {
  assets ??= Promise.all([readFile(new URL("./anton.ttf", import.meta.url)), readFile(new URL("./cai-script.png", import.meta.url))]).then(([anton, cai]) => ({
    anton,
    cai: `data:image/png;base64,${cai.toString("base64")}`,
  }));
  return assets;
}

export const ogFonts = (anton: Buffer) => [{ name: "Anton", data: anton, style: "normal" as const, weight: 400 as const }];

/** An uploaded picture (stored as WebP) as a PNG the preview renderer can draw, or null. */
export async function uploadAsPng(url: string | null | undefined, width = 520): Promise<string | null> {
  if (!url?.startsWith("/uploads/")) return null;
  const data = await readImage(url.slice("/uploads/".length)).catch(() => null);
  if (!data) return null;
  const png = await sharp(data).resize({ width, height: width, fit: "inside", withoutEnlargement: true }).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

/** The VYBECAI wordmark: block letters with the pink brush "CAI" over them, like the site header. */
export function Wordmark({ size, cai, color = INK }: { size: number; cai: string; color?: string }) {
  return (
    <div style={{ display: "flex", position: "relative", fontFamily: "Anton", fontSize: size, lineHeight: 1, color }}>
      <span>VYBECAI</span>
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn by the preview renderer, not a page */}
      <img src={cai} alt="" style={{ position: "absolute", left: "52%", top: "6%", width: "55%" }} />
    </div>
  );
}

export function Star({ size, color = PINK }: { size: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <path d="M50 0C53 35 65 47 100 50C65 53 53 65 50 100C47 65 35 53 0 50C35 47 47 35 50 0Z" fill={color} />
    </svg>
  );
}
