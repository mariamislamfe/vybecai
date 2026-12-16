import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export type StoreSettings = { shippingFee: number; freeShippingOver: number; notifyEmails: string[] };
export type PixelSettings = { meta: string[]; tiktok: string[] };
/** The countdown on the home page, for a launch or any occasion (a drop, a sale…).
 *  `at`: ISO time (UTC); null or past = no countdown. `label`: its name, e.g. "Launch". */
export type LaunchSettings = { at: string | null; label: string };
export type UpcomingCountdown = { at: string; label: string };
/** How customers reach VYBECAI, shown in the footer. Empty = not shown.
 *  Phones as typed ("+20 100 123 4567"); socials as full https links. */
export type ContactSettings = {
  phones: string[];
  whatsapp: string;
  email: string;
  instagram: string;
  tiktok: string;
  facebook: string;
};

const DEFAULTS = {
  store: { shippingFee: 6000, freeShippingOver: 0, notifyEmails: [] } as StoreSettings,
  pixels: { meta: [], tiktok: [] } as PixelSettings,
  launch: { at: null, label: "Launch" } as LaunchSettings,
  contact: { phones: [], whatsapp: "", email: "", instagram: "", tiktok: "", facebook: "" } as ContactSettings,
};

export async function getSetting<K extends keyof typeof DEFAULTS>(key: K): Promise<(typeof DEFAULTS)[K]> {
  const row = await db.query.settings.findFirst({ where: eq(schema.settings.key, key) });
  return { ...DEFAULTS[key], ...((row?.value as object) ?? {}) } as (typeof DEFAULTS)[K];
}

export async function putSetting<K extends keyof typeof DEFAULTS>(key: K, value: (typeof DEFAULTS)[K]) {
  await db
    .insert(schema.settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value } });
}

/** The countdown if its time is still ahead, else null. */
export async function getUpcomingLaunch(): Promise<UpcomingCountdown | null> {
  const { at, label } = await getSetting("launch");
  return at && Date.parse(at) > Date.now() ? { at, label: label || "Launch" } : null;
}

const CAIRO = "Africa/Cairo";
/** "2027-01-15T20:00" read as Cairo wall-clock time (handles summer time) → UTC Date. */
export function cairoLocalToDate(local: string): Date | null {
  const m = local.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const offset = (t: number) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone: CAIRO, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
        .formatToParts(t)
        .map((x) => [x.type, x.value]),
    );
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - t;
  };
  const t = guess - offset(guess - offset(guess));
  return Number.isFinite(t) ? new Date(t) : null;
}

/** UTC ISO → "2027-01-15T20:00" in Cairo time, for a datetime-local field. */
export function dateToCairoLocal(iso: string | null): string {
  if (!iso) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: CAIRO, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
