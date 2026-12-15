import "server-only";

/* JSON endpoints accept only same-origin JSON requests: blocks cross-site form posts (CSRF). */
export function isSameOriginJson(req: Request) {
  if (!(req.headers.get("content-type") || "").includes("application/json")) return false;
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin fetches from older browsers may omit it; cookies are SameSite=Lax anyway
  try {
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
