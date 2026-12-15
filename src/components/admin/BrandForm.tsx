"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addBrandAdmin, deleteBrand, removeBrandAdmin, saveBrand } from "@/app/admin/(panel)/brands/actions";
import { SingleImageUpload, type Img } from "./ImageUpload";

export type BrandFormValue = {
  id?: string;
  name: string;
  description: string;
  accent: string;
  commissionPct: string;
  active: boolean;
  logo: Img | null;
  cover: Img | null;
  categoryIds: string[];
};

export default function BrandForm({ initial, categories, slug, stats }: { initial: BrandFormValue; categories: { id: string; name: string }[]; slug?: string; stats?: { products: number; orders: number } }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const busy = useRef(false);
  const set = <K extends keyof BrandFormValue>(k: K, val: BrandFormValue[K]) => {
    setSaved(false);
    setV((p) => ({ ...p, [k]: val }));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (busy.current) return;
        busy.current = true;
        setError(null);
        start(async () => {
          const r = await saveBrand(v);
          busy.current = false;
          if (r.error) return setError(r.error);
          setSaved(true);
          if (!v.id && r.id) router.replace(`/admin/brands/${r.id}?created=1`);
          else router.replace(`/admin/brands/${v.id}?saved=${Date.now()}`);
        });
      }}
      className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
    >
      <div className="space-y-4">
        <section className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div>
            <label className="label" htmlFor="b-name">Brand name</label>
            <input id="b-name" required maxLength={60} value={v.name} onChange={(e) => set("name", e.target.value)} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="b-desc">Short description</label>
            <textarea id="b-desc" rows={3} maxLength={600} value={v.description} onChange={(e) => set("description", e.target.value)} className="field" placeholder="One or two lines shown on the brand page." />
          </div>
          <fieldset>
            <legend className="label">Sells in</legend>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const on = v.categoryIds.includes(c.id);
                return (
                  <label key={c.id} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm ${on ? "border-ink bg-ink text-white" : "border-line"}`}>
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => set("categoryIds", on ? v.categoryIds.filter((x) => x !== c.id) : [...v.categoryIds, c.id])} />
                    {on ? "✓ " : ""}{c.name}
                  </label>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted">The brand shows up inside these categories. Adding a product in another category adds it there too.</p>
          </fieldset>
        </section>

        <section className="grid grid-cols-1 gap-4 rounded-2xl border border-line bg-white p-5 sm:grid-cols-[180px_minmax(0,1fr)] sm:p-6">
          <SingleImageUpload label="Logo (any shape, transparent PNG is best)" folder="brands" fit="contain" aspect="aspect-[16/10]" value={v.logo} onChange={(x) => set("logo", x)} />
          <SingleImageUpload label="Cover (wide)" folder="brands" value={v.cover} onChange={(x) => set("cover", x)} aspect="aspect-[16/9]" />
        </section>
      </div>

      <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <section className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div>
            <label className="label" htmlFor="b-accent">Brand colour</label>
            <div className="flex items-center gap-3">
              <input id="b-accent" type="color" value={v.accent} onChange={(e) => set("accent", e.target.value)} className="h-11 w-16 cursor-pointer rounded-lg border border-line" />
              <input aria-label="Brand colour hex" dir="ltr" maxLength={7} value={v.accent} onChange={(e) => set("accent", e.target.value)} className="field w-32 font-mono text-sm" />
            </div>
            <p className="mt-2 text-xs text-muted">Themes the brand page, product tags and buttons.</p>
          </div>
          <div>
            <label className="label" htmlFor="b-com">VYBECAI commission (%)</label>
            <input id="b-com" inputMode="decimal" dir="ltr" required value={v.commissionPct} onChange={(e) => set("commissionPct", e.target.value)} className="field w-32 text-start" />
            <p className="mt-2 text-xs text-muted">Your share of each sale. Used for the earnings figures. Changing it affects new orders only.</p>
          </div>
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-ink" checked={v.active} onChange={(e) => set("active", e.target.checked)} /> Visible in the store</label>
        </section>

        {/* live preview of the brand theme */}
        <div className="overflow-hidden rounded-2xl border border-line" aria-hidden="true">
          <div className="p-5 text-white" style={{ background: v.accent }}>
            <p className="text-[10px] tracking-widest uppercase opacity-70">Preview</p>
            <p className="mt-1 text-2xl font-bold" style={{ fontStretch: "118%" }}>{v.name || "Brand name"}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-white p-5">
          {error && <p role="alert" className="mb-3 rounded-xl bg-bad/10 p-3 text-sm text-bad">{error}</p>}
          {saved && !error && <p role="status" className="mb-3 rounded-xl bg-ok/10 p-3 text-sm text-ok">Saved.</p>}
          <button disabled={pending} className="btn btn-solid w-full">{pending ? "Saving…" : v.id ? "Save brand" : "Create brand"}</button>
          {v.id && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              {slug && <Link href={`/b/${slug}`} target="_blank" className="text-muted underline-offset-4 hover:underline">View in store ↗</Link>}
              <button
                type="button"
                className="min-h-11 text-bad underline-offset-4 hover:underline"
                onClick={() => {
                  const msg = `Remove “${v.name}”?\n\nThis permanently deletes the brand, its ${stats?.products ?? 0} product(s) and its brand-admin logins. Past orders (${stats?.orders ?? 0}) keep their details and still count in your earnings. This can't be undone.\n\nTip: untick “Visible in the store” to hide it instead.`;
                  if (!confirm(msg)) return;
                  start(async () => {
                    await deleteBrand(v.id!);
                    router.replace("/admin/brands?deleted=1");
                  });
                }}
              >
                Remove brand
              </button>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}

export function BrandAdmins({ brandId, users }: { brandId: string; users: { id: string; name: string; email: string }[] }) {
  const [s, action, pending] = useActionState(addBrandAdmin, null);
  const [busy, start] = useTransition();
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 className="eyebrow text-muted">Brand admins</h2>
      <p className="mt-2 text-sm text-muted">They can only see orders that include this brand&apos;s products, and they get a notification for each new one. They can&apos;t edit anything.</p>
      {users.length > 0 && (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {users.map((u) => (
            <li key={u.id} className="flex min-h-14 items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0"><span className="font-medium">{u.name}</span> <span className="break-all text-muted" dir="ltr">{u.email}</span></span>
              <button
                type="button"
                disabled={busy}
                className="min-h-11 shrink-0 text-bad underline-offset-4 hover:underline"
                onClick={() => confirm(`Remove ${u.name}'s access?`) && start(() => removeBrandAdmin(u.id))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form action={action} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <input type="hidden" name="brandId" value={brandId} />
        <div><label className="label" htmlFor="ba-name">Name</label><input id="ba-name" name="name" required maxLength={80} className="field" /></div>
        <div><label className="label" htmlFor="ba-email">Email</label><input id="ba-email" name="email" type="email" dir="ltr" required className="field text-start" /></div>
        <div><label className="label" htmlFor="ba-pass">Starting password</label><input id="ba-pass" name="password" type="text" autoComplete="off" required minLength={8} className="field" /></div>
        <button disabled={pending} className="btn btn-ghost min-h-12">{pending ? "Adding…" : "Add admin"}</button>
      </form>
      {s?.error && <p role="alert" className="mt-3 text-sm text-bad">{s.error}</p>}
      {s?.ok && <p role="status" className="mt-3 text-sm text-ok">{s.ok}</p>}
    </section>
  );
}
