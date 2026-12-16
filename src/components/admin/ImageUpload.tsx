"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

export type Img = { url: string; width: number; height: number; optionValue?: string | null };
const MAX_SEND = 3.5 * 1024 * 1024; // the host refuses bodies over 4.5 MB
const MAX_PICK = 40 * 1024 * 1024;

/* Phone photos are often 5–15 MB. Shrink them in the browser (long edge 2400 px, WebP) before
 * sending; the server still decodes, checks and re-encodes everything it receives. */
async function shrink(file: File): Promise<Blob> {
  if (file.size <= MAX_SEND && !/heic|heif/i.test(file.type)) return file;
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`${file.name} can't be read here. Save it as JPG or PNG and try again.`);
  }
  for (const [edge, q] of [[2400, 0.9], [2000, 0.82], [1600, 0.75]] as const) {
    const k = Math.min(1, edge / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", q));
    if (out && out.size <= MAX_SEND) { bmp.close(); return out; }
  }
  bmp.close();
  throw new Error(`${file.name} is too large even after shrinking.`);
}

async function upload(file: File, folder: string): Promise<Img> {
  if (file.size > MAX_PICK) throw new Error(`${file.name} is larger than 40 MB.`);
  const fd = new FormData();
  fd.append("file", await shrink(file), file.name.replace(/\.[^.]+$/, "") + ".webp");
  fd.append("folder", folder);
  const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Upload failed.");
  return { url: data.url, width: data.width, height: data.height };
}

/* Many photos: drag to reorder is replaced by ← → buttons (works on touch, keyboard, screen readers). */
export function MultiImageUpload({ value, onChange, folder = "products", max = 24, options = [], optionLabel = "Option" }: { value: Img[]; onChange: (v: Img[]) => void; folder?: string; max?: number; options?: string[]; optionLabel?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // uploads finish one by one; always append to the newest list
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = [...files].slice(0, Math.max(0, max - value.length));
    setBusy((b) => b + list.length);
    for (const f of list) {
      try {
        const img = await upload(f, folder);
        latest.current = [...latest.current, img];
        onChange(latest.current);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy((b) => b - 1);
      }
    }
    if (input.current) input.current.value = "";
  }
  const move = (i: number, d: number) => {
    const n = [...value];
    const [x] = n.splice(i, 1);
    n.splice(i + d, 0, x);
    onChange(n);
  };

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {value.map((im, i) => (
          <li key={im.url} className="group relative">
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-paper">
              <Image src={im.url} alt={`Photo ${i + 1}`} fill sizes="160px" className="object-cover" />
              {i === 0 && <span className="absolute start-1.5 top-1.5 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold">Cover</span>}
            </div>
            <div className="mt-1 flex justify-between">
              <button type="button" className="grid size-11 place-items-center rounded-lg text-sm hover:bg-paper disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move photo ${i + 1} earlier`}>←</button>
              <button type="button" className="grid size-11 place-items-center rounded-lg text-sm text-bad hover:bg-bad/10" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={`Remove photo ${i + 1}`}>✕</button>
              <button type="button" className="grid size-11 place-items-center rounded-lg text-sm hover:bg-paper disabled:opacity-30" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label={`Move photo ${i + 1} later`}>→</button>
            </div>
            {options.length > 1 && (
              <select
                aria-label={`${optionLabel} shown in photo ${i + 1}`}
                value={im.optionValue && options.includes(im.optionValue) ? im.optionValue : ""}
                onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, optionValue: e.target.value || null } : x)))}
                className="field min-h-11 py-1.5 text-xs"
              >
                <option value="">Every {optionLabel.toLowerCase()}</option>
                {options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            )}
          </li>
        ))}
        {Array.from({ length: busy }).map((_, i) => (
          <li key={`b${i}`} className="grid aspect-[4/5] animate-pulse place-items-center rounded-xl bg-paper text-xs text-muted">Uploading…</li>
        ))}
        {value.length + busy < max && (
          <li>
            <button type="button" onClick={() => input.current?.click()} className="grid aspect-[4/5] w-full place-items-center rounded-xl border-2 border-dashed border-line text-sm text-muted hover:border-ink hover:text-ink">
              + Add photos
            </button>
          </li>
        )}
      </ul>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
      <p className="mt-2 text-xs text-muted">JPG, PNG, WebP or AVIF, straight from the phone is fine — big photos are shrunk, resized to 2000px and converted to WebP automatically. First photo is the cover.{options.length > 1 && ` Set which ${optionLabel.toLowerCase()} each photo shows, and the store shows those photos when a shopper picks it.`}</p>
      {error && <p role="alert" className="mt-2 text-sm text-bad">{error}</p>}
    </div>
  );
}

export function SingleImageUpload({ value, onChange, folder, label, aspect = "aspect-square", fit = "cover" }: { value: Img | null; onChange: (v: Img | null) => void; folder: string; label: string; aspect?: string; fit?: "cover" | "contain" }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <p className="label">{label}</p>
      <div className={`relative ${aspect} w-full overflow-hidden rounded-xl border border-line bg-paper`}>
        {value && <Image src={value.url} alt="" fill sizes="400px" className={fit === "contain" ? "object-contain p-4" : "object-cover"} />}
        <div className="absolute inset-0 flex items-end justify-end gap-2 p-2">
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="rounded-full bg-white px-4 py-2 text-xs font-medium shadow-sm">
            {busy ? "Uploading…" : value ? "Replace" : "Upload"}
          </button>
          {value && <button type="button" onClick={() => onChange(null)} className="rounded-full bg-white px-3 py-2 text-xs text-bad shadow-sm">Remove</button>}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          setError(null);
          try {
            onChange(await upload(f, folder));
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
            e.target.value = "";
          }
        }}
      />
      {error && <p role="alert" className="mt-2 text-sm text-bad">{error}</p>}
    </div>
  );
}
