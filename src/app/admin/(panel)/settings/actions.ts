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
