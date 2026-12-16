import { readImage } from "@/lib/images";

/* Serves uploaded photos from the database. Names are random and never reused, so they cache forever
 * (s-maxage lets the CDN keep them too, so the database is asked once per photo). */
export async function GET(_req: Request, ctx: RouteContext<"/uploads/[...path]">) {
  const { path: parts } = await ctx.params;
  const data = await readImage(parts.join("/"));
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
