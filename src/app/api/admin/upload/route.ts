import { getAdmin } from "@/lib/auth";
import { ImageError, MAX_UPLOAD_BYTES, storeImage } from "@/lib/images";
import { rateLimit } from "@/lib/rate-limit";

const FOLDERS = ["products", "brands", "categories"] as const;

/* Owner-only. The file is decoded by sharp (real type check), resized to ≤2000px and saved as WebP. */
export async function POST(req: Request) {
  const u = await getAdmin();
  if (!u || u.role !== "OWNER") return Response.json({ error: "Not authorised" }, { status: 401 });
  const rl = await rateLimit("upload", 60, 300, u.id);
  if (!rl.ok) return Response.json({ error: "Too many uploads. Wait a minute." }, { status: 429 });

  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_UPLOAD_BYTES + 64 * 1024) return Response.json({ error: "Image is larger than 12 MB." }, { status: 413 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "Upload failed. Try again." }, { status: 400 });
  }
  const file = form.get("file");
  const folder = String(form.get("folder") ?? "products");
  if (!(file instanceof File)) return Response.json({ error: "Choose an image." }, { status: 400 });
  if (!FOLDERS.includes(folder as (typeof FOLDERS)[number])) return Response.json({ error: "Bad folder" }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return Response.json({ error: "Image is larger than 12 MB." }, { status: 413 });

  try {
    const img = await storeImage(Buffer.from(await file.arrayBuffer()), folder as (typeof FOLDERS)[number]);
    return Response.json(img, { status: 201 });
  } catch (e) {
    if (e instanceof ImageError) return Response.json({ error: e.message }, { status: 422 });
    console.error("upload failed", e);
    return Response.json({ error: "Upload failed. Try again." }, { status: 500 });
  }
}
