import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "vy_admin";
export const CUSTOMER_COOKIE = "vy_customer";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days

let cachedKey: Uint8Array | null = null;
function key(): Uint8Array {
  if (cachedKey) return cachedKey;
  let secret = process.env.SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set in production.");
    // development only: a random secret kept in the git-ignored .data folder
    const file = path.join(/* turbopackIgnore: true */ process.cwd(), ".data", "session-secret");
    try {
      secret = fs.readFileSync(file, "utf8");
    } catch {
      secret = crypto.randomBytes(48).toString("base64url");
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, secret);
    }
  }
  if (secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  cachedKey = new TextEncoder().encode(secret);
  return cachedKey;
}

export type SessionPayload = { sub: string; v: number; kind: "admin" | "customer" };

export async function signSession(p: SessionPayload) {
  return new SignJWT({ v: p.v, kind: p.kind })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.sub)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
}

export async function readSession(cookieName: string, kind: SessionPayload["kind"]): Promise<SessionPayload | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (payload.kind !== kind || typeof payload.sub !== "string" || typeof payload.v !== "number") return null;
    return { sub: payload.sub, v: payload.v, kind };
  } catch {
    return null;
  }
}

export async function setSessionCookie(cookieName: string, p: SessionPayload) {
  (await cookies()).set(cookieName, await signSession(p), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSessionCookie(cookieName: string) {
  (await cookies()).delete(cookieName);
}
