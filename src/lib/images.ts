import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import sharp, { type Metadata } from "sharp";
import { db, schema } from "../db";

/** Older installs kept photos on disk; still read from here if a photo isn't in the database. */
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "uploads");
/* Vercel refuses request bodies over 4.5 MB; the dashboard shrinks big photos before sending. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_EDGE = 2000;
const MAX_BYTES = 200 * 1024;

export type StoredImage = { url: string; width: number; height: number; bytes: number };

/**
 * Validates by decoding (not by file name or the browser's MIME type), then
 * stores a WebP no larger than 2000px on its long edge. Originals are never kept.
 */
export async function storeImage(
  input: Buffer,
  folder: "products" | "brands" | "categories",
  opts: { maxEdge?: number; quality?: number } = {},
): Promise<StoredImage> {
  if (input.byteLength > MAX_UPLOAD_BYTES) throw new ImageError("Image is larger than 4 MB.");
  let meta: Metadata;
  try {
    meta = await sharp(input, { failOn: "error" }).metadata();
  } catch {
    throw new ImageError("That file is not an image we can read.");
  }
  if (!meta.format || !["jpeg", "png", "webp", "avif", "heif", "gif", "tiff"].includes(meta.format)) {
    throw new ImageError("Use a JPG, PNG, WebP or AVIF image.");
  }
  // long edge at least 200 px; wide logos (e.g. 546 × 129) are fine
  const w = meta.width ?? 0, h = meta.height ?? 0;
  if (Math.max(w, h) < 200 || Math.min(w, h) < 48) {
    throw new ImageError("Image is too small; use at least 200 px on the long side.");
  }
  // Budget: each stored image under 200 KB. Step quality down, then size, until it fits.
  let edge = opts.maxEdge ?? MAX_EDGE;
  let quality = opts.quality ?? 80;
  const encode = () =>
    sharp(input, { failOn: "error" })
      .rotate()
      .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
      .webp({ quality, effort: 5 })
      .toBuffer({ resolveWithObject: true });
  let { data, info } = await encode();
  while (data.byteLength > MAX_BYTES && (quality > 60 || edge > 1400)) {
    if (quality > 60) quality -= 8;
    else edge = Math.round(edge * 0.85);
    ({ data, info } = await encode());
  }

  const rel = `${folder}/${crypto.randomUUID()}.webp`;
  await db.insert(schema.media).values({ path: rel, data, mime: "image/webp", bytes: data.byteLength });
  return { url: `/uploads/${rel}`, width: info.width, height: info.height, bytes: data.byteLength };
}

const SAFE_PATH = /^(products|brands|categories)\/[a-f0-9-]{36}\.webp$/;

/** The stored bytes for a /uploads/… path, or null. */
export async function readImage(rel: string): Promise<Buffer | null> {
  if (!SAFE_PATH.test(rel)) return null;
  const row = await db.query.media.findFirst({ where: eq(schema.media.path, rel), columns: { data: true } });
  if (row) return Buffer.from(row.data);
  try {
    return await fs.readFile(path.join(UPLOAD_DIR, rel));
  } catch {
    return null;
  }
}

export async function deleteImage(url: string | null | undefined) {
  if (!url || !url.startsWith("/uploads/")) return;
  const rel = url.slice("/uploads/".length);
  if (!SAFE_PATH.test(rel)) return;
  await db.delete(schema.media).where(eq(schema.media.path, rel));
  await fs.rm(path.join(UPLOAD_DIR, rel), { force: true }).catch(() => {});
}

export class ImageError extends Error {}
