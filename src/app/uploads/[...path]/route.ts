import fs from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/images";

/* Serves admin uploads. Files are immutable (random names), so they cache forever. */
export async function GET(_req: Request, ctx: RouteContext<"/uploads/[...path]">) {
  const { path: parts } = await ctx.params;
  const full = path.resolve(UPLOAD_DIR, ...parts);
  if (!full.startsWith(path.resolve(UPLOAD_DIR) + path.sep) || !full.endsWith(".webp")) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const data = await fs.readFile(full);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
