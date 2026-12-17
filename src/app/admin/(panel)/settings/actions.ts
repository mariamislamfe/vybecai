"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertOwner } from "@/lib/auth";
import { cairoLocalToDate, getSetting, putSetting } from "@/lib/settings";

export type SettingsState = { error?: string; ok?: string } | null;
const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

export async function saveStoreSettings(_: SettingsState, fd: FormData): Promise<SettingsState> {
  await assertOwner();
  const p = z
    .object({
      shippingFee: z.coerce.number().min(0, "Delivery fee can't be negative.").max(100000),
      freeShippingOver: z.coerce.number().min(0).max(10_000_000),
      notifyEmails: z.array(z.email("One of the notification emails isn't valid.")).max(10, "10 emails max."),
    })
    .safeParse({ shippingFee: fd.get("shippingFee"), freeShippingOver: fd.get("freeShippingOver"), notifyEmails: lines(fd.get("notifyEmails")).map((e) => e.toLowerCase()) });
  if (!p.success) return { error: p.error.issues[0].message };
  await putSetting("store", {
    shippingFee: Math.round(p.data.shippingFee * 100),
    freeShippingOver: Math.round(p.data.freeShippingOver * 100),
    notifyEmails: [...new Set(p.data.notifyEmails)],
  });
  revalidatePath("/", "layout");
  return { ok: "Store settings saved." };
}

export async function savePixels(_: SettingsState, fd: FormData): Promise<SettingsState> {
  await assertOwner();
  const meta = [...new Set(lines(fd.get("meta")))];
  const tiktok = [...new Set(lines(fd.get("tiktok")).map((s) => s.toUpperCase()))];
  if (meta.length > 5 || tiktok.length > 5) return { error: "Up to 5 IDs of each kind." };
  const badMeta = meta.find((m) => !/^\d{10,20}$/.test(m));
  if (badMeta) return { error: `“${badMeta.slice(0, 30)}” isn't a Meta Pixel ID — it should be 10–20 digits.` };
  const badTt = tiktok.find((t) => !/^[A-Z0-9]{15,25}$/.test(t));
  if (badTt) return { error: `“${badTt.slice(0, 30)}” isn't a TikTok Pixel ID — letters and digits only, like C4ABC123DEF456GHI789.` };
  await putSetting("pixels", { meta, tiktok });
  revalidatePath("/", "layout");
  return { ok: meta.length || tiktok.length ? "Tracking pixels saved. They load on the storefront only." : "Tracking turned off." };
}

/* A phone as people type it: digits, spaces, dashes, one leading +. 8–15 digits in all. */
const PHONE = /^\+?[\d\s-]{8,20}$/;
const digits = (s: string) => s.replace(/\D/g, "");
/** A social link must be https and on that network's own site. A bare @handle is turned into its link. */
function socialUrl(raw: string, hosts: string[], base: string): string | null {
  const v = raw.trim();
  if (!v) return "";
  const handle = v.match(/^@?([A-Za-z0-9._-]{2,60})$/);
  if (handle) return `${base}${handle[1]}`;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
    if (!hosts.includes(host)) return null;
    u.protocol = "https:";
    u.hash = "";
    u.search = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

export async function saveContact(_: SettingsState, fd: FormData): Promise<SettingsState> {
  await assertOwner();
  const phones = String(fd.get("phones") ?? "")
    .split(/[\n,]+/)
    .map((s) => s.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  if (phones.length > 3) return { error: "Up to 3 phone numbers." };
  const badPhone = phones.find((p) => !PHONE.test(p) || digits(p).length < 8 || digits(p).length > 15);
  if (badPhone) return { error: `“${badPhone.slice(0, 30)}” isn't a phone number. Use digits, like 0100 123 4567 or +20 100 123 4567.` };

  const whatsapp = String(fd.get("whatsapp") ?? "").trim().replace(/\s+/g, " ");
  if (whatsapp && (!PHONE.test(whatsapp) || digits(whatsapp).length < 8 || digits(whatsapp).length > 15))
    return { error: "The WhatsApp number isn't valid. Use digits, like +20 100 123 4567." };

  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (email && !z.email().safeParse(email).success) return { error: "The email isn't valid." };

  const instagram = socialUrl(String(fd.get("instagram") ?? ""), ["instagram.com"], "https://www.instagram.com/");
  if (instagram === null) return { error: "The Instagram link should be an instagram.com link or an @handle." };
  const tiktok = socialUrl(String(fd.get("tiktok") ?? ""), ["tiktok.com"], "https://www.tiktok.com/@");
  if (tiktok === null) return { error: "The TikTok link should be a tiktok.com link or an @handle." };
  const facebook = socialUrl(String(fd.get("facebook") ?? ""), ["facebook.com", "fb.com"], "https://www.facebook.com/");
  if (facebook === null) return { error: "The Facebook link should be a facebook.com link or a page name." };

  await putSetting("contact", { phones: [...new Set(phones)], whatsapp, email, instagram, tiktok, facebook });
  revalidatePath("/", "layout");
  return { ok: "Contact details saved. They show in the footer of every page." };
}

export async function saveLaunch(_: SettingsState, fd: FormData): Promise<SettingsState> {
  await assertOwner();
  if (fd.get("clear") === "1") {
    const { label } = await getSetting("launch");
    await putSetting("launch", { at: null, label });
    revalidatePath("/", "layout");
    return { ok: "Countdown removed." };
  }
  const label = String(fd.get("label") ?? "").trim().replace(/\s+/g, " ");
  if (!label) return { error: "Give the countdown a name, like “Launch” or “Summer drop”." };
  if (label.length > 30) return { error: "Keep the name to 30 characters or fewer." };
  const raw = String(fd.get("at") ?? "").trim();
  const at = cairoLocalToDate(raw);
  if (!at) return { error: "Pick a date and a time." };
  if (at.getTime() <= Date.now()) return { error: "That time has already passed. Pick a time in the future." };
  if (at.getTime() > Date.now() + 366 * 86400_000) return { error: "Pick a date within the next year." };
  await putSetting("launch", { at: at.toISOString(), label });
  revalidatePath("/", "layout");
  return { ok: `“${label}” countdown saved. It shows on the home page until that moment, then hides itself.` };
}

const FAQ_MAX = 20;
export async function saveFaq(_: SettingsState, fd: FormData): Promise<SettingsState> {
  await assertOwner();
  const clean = (v: FormDataEntryValue) => String(v).trim().replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
  const qs = fd.getAll("q").map(clean);
  const as = fd.getAll("a").map(clean);
  if (qs.length !== as.length) return { error: "Something went wrong. Reload the page and try again." };
  const items = qs.map((q, i) => ({ q, a: as[i] })).filter((x) => x.q || x.a);
  const half = items.findIndex((x) => !x.q || !x.a);
  if (half >= 0) return { error: `Question ${half + 1} needs both a question and an answer.` };
  if (items.length > FAQ_MAX) return { error: `Up to ${FAQ_MAX} questions.` };
  const long = items.findIndex((x) => x.q.length > 160 || x.a.length > 1000);
  if (long >= 0) return { error: `Question ${long + 1} is too long. Keep questions under 160 characters and answers under 1000.` };
  await putSetting("faq", { items });
  revalidatePath("/", "layout");
  return { ok: items.length ? "Questions saved. They show in the footer and on the FAQ page." : "All questions removed. The FAQ is hidden." };
}
