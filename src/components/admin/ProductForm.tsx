"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteProduct, saveProduct } from "@/app/admin/(panel)/products/actions";
import type { SizeGuide } from "@/db/schema";
import { MultiImageUpload, type Img } from "./ImageUpload";

type V = { key: string; id?: string; name: string; option2: string; price: string; stock: string };
export type ProductFormValue = {
  id?: string;
  name: string;
  description: string;
  brandId: string;
  categoryId: string;
  price: string;
  compareAt: string;
  optionName: string;
  option2Name: string;
  sizeGuide: SizeGuide | null;
  collectionId: string;
  active: boolean;
  featured: boolean;
  images: Img[];
  variants: Omit<V, "key">[];
};

const PRESETS: Record<string, string[]> = {
  Size: ["S", "M", "L", "XL"],
  Colour: ["Black", "White"],
  Volume: ["50 ml", "100 ml"],
  Flavour: ["Chocolate", "Vanilla"],
};

export default function ProductForm({ initial, brands, categories, slug }: { initial: ProductFormValue; brands: { id: string; name: string; collections: { id: string; name: string }[] }[]; categories: { id: string; name: string }[]; slug?: string }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [vars, setVars] = useState<V[]>(() => initial.variants.map((x, i) => ({ ...x, key: x.id ?? `n${i}` })));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const n = useRef(0);
  // a ref blocks the second click of a double click before React re-renders
  const busy = useRef(false);
  const set = <K extends keyof ProductFormValue>(k: K, val: ProductFormValue[K]) => {
    setSaved(false);
    setV((p) => ({ ...p, [k]: val }));
  };
  const addVar = (name = "", option2 = "") => setVars((p) => [...p, { key: `n${++n.current}-${Date.now()}`, name, option2, price: "", stock: "10" }]);
  const two = v.option2Name.trim() !== "";
  const values1 = [...new Set(vars.map((x) => x.name.trim()).filter(Boolean))];
  const preset2 = PRESETS[v.option2Name.trim()];
  // e.g. "Add S, M, L, XL to every colour": only the combinations that are missing
  const fillCombos = () => {
    for (const a of values1) for (const b of preset2) if (!vars.some((x) => x.name.trim() === a && x.option2.trim() === b)) addVar(a, b);
    // rows that had a colour but no size yet are replaced by the full set
    setVars((p) => p.filter((x) => x.option2.trim() !== "" || !values1.includes(x.name.trim())));
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setError(null);
    start(async () => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const r = await saveProduct({ ...v, variants: vars.map(({ key, ...x }) => x) });
      busy.current = false;
      if (r.error) {
        setError(r.error);
        return;
      }
      setSaved(true);
      if (!v.id && r.id) router.replace(`/admin/products/${r.id}?created=1`);
      else router.replace(`/admin/products/${v.id}?saved=${Date.now()}`);
    });
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <section className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div>
            <label className="label" htmlFor="p-name">Product name</label>
            <input id="p-name" required maxLength={120} value={v.name} onChange={(e) => set("name", e.target.value)} className="field" placeholder="e.g. Heavyweight Hoodie" />
          </div>
          <div>
            <label className="label" htmlFor="p-desc">Description</label>
            <textarea id="p-desc" rows={5} maxLength={4000} value={v.description} onChange={(e) => set("description", e.target.value)} className="field" placeholder="Material, fit, notes…" />
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <h2 className="eyebrow mb-4 text-muted">Photos</h2>
          <MultiImageUpload value={v.images} onChange={(imgs) => set("images", imgs)} options={values1} optionLabel={v.optionName || "Option"} />
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <div className="w-44">
              <label className="label" htmlFor="p-opt">First option</label>
              <input id="p-opt" list="opt-names" maxLength={30} value={v.optionName} onChange={(e) => set("optionName", e.target.value)} className="field" />
            </div>
            <div className="w-44">
              <label className="label" htmlFor="p-opt2">Second option <span className="font-normal normal-case">(optional)</span></label>
              <input id="p-opt2" list="opt-names" maxLength={30} value={v.option2Name} onChange={(e) => set("option2Name", e.target.value)} className="field" placeholder="e.g. Size" />
            </div>
            <datalist id="opt-names">{Object.keys(PRESETS).map((k) => <option key={k} value={k} />)}</datalist>
            {PRESETS[v.optionName] && vars.length === 0 && (
              <button type="button" className="btn btn-ghost min-h-11" onClick={() => PRESETS[v.optionName].forEach((x) => addVar(x))}>
                Add {PRESETS[v.optionName].join(", ")}
              </button>
            )}
            {two && preset2 && values1.length > 0 && (
              <button type="button" className="btn btn-ghost min-h-11" onClick={fillCombos}>
                Add {preset2.join(", ")} to every {v.optionName.toLowerCase() || "option"}
              </button>
            )}
          </div>
          <p className="mb-3 text-xs text-muted">Shoppers answer one question per option, e.g. “Which colour?” then “Your size?”. Use a second option only when a product has both.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="pb-2 text-start font-medium">{v.optionName || "Option"}</th>
                  {two && <th className="pb-2 text-start font-medium">{v.option2Name}</th>}
                  <th className="pb-2 text-start font-medium">Price (EGP) <span className="font-normal">— empty = product price</span></th>
                  <th className="pb-2 text-start font-medium">Stock</th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody>
                {vars.map((x, i) => (
                  <tr key={x.key}>
                    <td className="py-1 pe-2"><input aria-label={`Option ${i + 1} name`} required maxLength={40} value={x.name} onChange={(e) => setVars((p) => p.map((y) => (y.key === x.key ? { ...y, name: e.target.value } : y)))} className="field py-2" /></td>
                    {two && <td className="py-1 pe-2"><input aria-label={`Option ${i + 1} ${v.option2Name}`} required maxLength={40} value={x.option2} onChange={(e) => setVars((p) => p.map((y) => (y.key === x.key ? { ...y, option2: e.target.value } : y)))} className="field py-2" /></td>}
                    <td className="py-1 pe-2"><input aria-label={`Option ${i + 1} price`} inputMode="decimal" dir="ltr" value={x.price} placeholder={v.price || "—"} onChange={(e) => setVars((p) => p.map((y) => (y.key === x.key ? { ...y, price: e.target.value } : y)))} className="field py-2 text-start" /></td>
                    <td className="py-1 pe-2"><input aria-label={`Option ${i + 1} stock`} inputMode="numeric" dir="ltr" required value={x.stock} onChange={(e) => setVars((p) => p.map((y) => (y.key === x.key ? { ...y, stock: e.target.value } : y)))} className={`field py-2 text-start ${x.stock === "0" ? "text-bad" : ""}`} /></td>
                    <td className="py-1"><button type="button" aria-label={`Remove option ${x.name || i + 1}`} onClick={() => setVars((p) => p.filter((y) => y.key !== x.key))} className="grid size-11 place-items-center rounded-lg text-bad hover:bg-bad/10">✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" onClick={() => addVar()} className="mt-3 text-sm font-medium underline underline-offset-4">+ Add option</button>
          <p className="mt-2 text-xs text-muted">Stock 0 shows the option as sold out. Products sell only while stock lasts.</p>
        </section>

        <SizeGuideEditor
          value={v.sizeGuide}
          onChange={(g) => set("sizeGuide", g)}
          sizes={two ? [...new Set(vars.map((x) => x.option2.trim()).filter(Boolean))] : values1}
        />
      </div>

      <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <section className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div>
            <label className="label" htmlFor="p-brand">Brand</label>
            <select id="p-brand" required value={v.brandId} onChange={(e) => { set("brandId", e.target.value); set("collectionId", ""); }} className="field">
              <option value="" disabled>Choose a brand…</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            {!brands.length && <p className="mt-1 text-xs text-bad">Add a brand first. <Link href="/admin/brands/new" className="underline">New brand</Link></p>}
          </div>
          {(() => {
            const secs = brands.find((b) => b.id === v.brandId)?.collections ?? [];
            if (!v.brandId) return null;
            return (
              <div>
                <label className="label" htmlFor="p-sec">Section in the brand</label>
                <select id="p-sec" value={v.collectionId} onChange={(e) => set("collectionId", e.target.value)} className="field" disabled={!secs.length}>
                  <option value="">{secs.length ? "None (only under “All”)" : "This brand has no sections"}</option>
                  {secs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <p className="mt-1 text-xs text-muted">Sections are set on the brand&apos;s page, e.g. Women / Men.</p>
              </div>
            );
          })()}
          <div>
            <label className="label" htmlFor="p-cat">Category</label>
            <select id="p-cat" required value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)} className="field">
              <option value="" disabled>Choose a category…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="p-price">Price (EGP)</label>
              <input id="p-price" required inputMode="decimal" dir="ltr" value={v.price} onChange={(e) => set("price", e.target.value)} className="field text-start" />
            </div>
            <div>
              <label className="label" htmlFor="p-was">Was (EGP)</label>
              <input id="p-was" inputMode="decimal" dir="ltr" value={v.compareAt} onChange={(e) => set("compareAt", e.target.value)} className="field text-start" placeholder="optional" />
            </div>
          </div>
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-ink" checked={v.active} onChange={(e) => set("active", e.target.checked)} /> Visible in the store</label>
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-ink" checked={v.featured} onChange={(e) => set("featured", e.target.checked)} /> Featured on the home page</label>
        </section>

        <div className="rounded-2xl border border-line bg-white p-5">
          {error && <p role="alert" className="mb-3 rounded-xl bg-bad/10 p-3 text-sm text-bad">{error}</p>}
          {saved && !error && <p role="status" className="mb-3 rounded-xl bg-ok/10 p-3 text-sm text-ok">Saved.</p>}
          <button disabled={pending} className="btn btn-solid w-full">{pending ? "Saving…" : v.id ? "Save changes" : "Create product"}</button>
          {v.id && slug && (
            <div className="mt-3 flex items-center justify-between text-sm">
              <Link href={`/p/${slug}`} target="_blank" className="text-muted underline-offset-4 hover:underline">View in store ↗</Link>
              <button
                type="button"
                disabled={pending}
                className="min-h-11 text-bad underline-offset-4 hover:underline"
                onClick={() => {
                  if (!confirm(`Delete “${v.name}” permanently? Past orders keep their details. This can't be undone.\n\nTip: untick “Visible in the store” to hide it instead.`)) return;
                  start(async () => {
                    const r = await deleteProduct(v.id!);
                    if (r.error) setError(r.error);
                    else router.replace("/admin/products?deleted=1");
                  });
                }}
              >
                Delete product
              </button>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}

/* The brand's size chart: measurements per size, and the heaviest weight each size fits
   (that powers "Find my size" on the product page). */
function SizeGuideEditor({ value, onChange, sizes }: { value: SizeGuide | null; onChange: (g: SizeGuide | null) => void; sizes: string[] }) {
  if (!value) {
    return (
      <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <h2 className="eyebrow text-muted">Size chart</h2>
        <p className="mt-2 text-sm text-muted">Optional. Shown under the size question, with “Find my size” by weight.</p>
        <button
          type="button"
          className="btn btn-ghost mt-4 min-h-11"
          onClick={() => onChange({ fields: ["Chest (cm)", "Length (cm)"], rows: (sizes.length ? sizes : ["S", "M", "L", "XL"]).map((s) => ({ size: s, values: ["", ""], maxKg: null })), note: "" })}
        >
          + Add a size chart
        </button>
      </section>
    );
  }
  const g = value;
  const setRow = (i: number, r: Partial<SizeGuide["rows"][number]>) => onChange({ ...g, rows: g.rows.map((x, k) => (k === i ? { ...x, ...r } : x)) });
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="eyebrow text-muted">Size chart</h2>
        <button type="button" className="min-h-11 text-sm text-bad underline-offset-4 hover:underline" onClick={() => onChange(null)}>Remove chart</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="pb-2 text-start font-medium">Size</th>
              {g.fields.map((f, k) => (
                <th key={k} className="pe-2 pb-2 text-start font-medium">
                  <div className="flex items-center gap-1">
                    <input
                      aria-label={`Measurement ${k + 1} name`}
                      maxLength={30}
                      value={f}
                      onChange={(e) => onChange({ ...g, fields: g.fields.map((x, j) => (j === k ? e.target.value : x)) })}
                      className="field py-1.5 text-xs"
                    />
                    <button type="button" aria-label={`Remove ${f || "measurement"}`} className="grid size-9 shrink-0 place-items-center rounded-lg text-bad hover:bg-bad/10" onClick={() => onChange({ ...g, fields: g.fields.filter((_, j) => j !== k), rows: g.rows.map((r) => ({ ...r, values: r.values.filter((_, j) => j !== k) })) })}>✕</button>
                  </div>
                </th>
              ))}
              <th className="pb-2 text-start font-medium">Fits up to (kg)</th>
              <th className="w-12" />
            </tr>
          </thead>
          <tbody>
            {g.rows.map((r, i) => (
              <tr key={i}>
                <td className="py-1 pe-2"><input aria-label={`Row ${i + 1} size`} required maxLength={20} value={r.size} onChange={(e) => setRow(i, { size: e.target.value })} className="field w-20 py-2" /></td>
                {g.fields.map((f, k) => (
                  <td key={k} className="py-1 pe-2">
                    <input aria-label={`${r.size || `Row ${i + 1}`} ${f}`} maxLength={20} dir="ltr" value={r.values[k] ?? ""} onChange={(e) => setRow(i, { values: g.fields.map((_, j) => (j === k ? e.target.value : (r.values[j] ?? ""))) })} className="field py-2 text-start" />
                  </td>
                ))}
                <td className="py-1 pe-2">
                  <input aria-label={`${r.size || `Row ${i + 1}`} fits up to kg`} inputMode="numeric" dir="ltr" maxLength={3} placeholder="—" value={r.maxKg ?? ""} onChange={(e) => { const d = e.target.value.replace(/\D/g, ""); setRow(i, { maxKg: d ? Number(d) : null }); }} className="field w-24 py-2 text-start" />
                </td>
                <td className="py-1"><button type="button" aria-label={`Remove size ${r.size || i + 1}`} onClick={() => onChange({ ...g, rows: g.rows.filter((_, k) => k !== i) })} className="grid size-11 place-items-center rounded-lg text-bad hover:bg-bad/10">✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-sm font-medium">
        <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => onChange({ ...g, rows: [...g.rows, { size: "", values: g.fields.map(() => ""), maxKg: null }] })}>+ Add size</button>
        {g.fields.length < 6 && <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => onChange({ ...g, fields: [...g.fields, ""], rows: g.rows.map((r) => ({ ...r, values: [...r.values, ""] })) })}>+ Add measurement</button>}
      </div>
      <label className="label mt-4" htmlFor="sg-note">Note under the chart</label>
      <input id="sg-note" maxLength={300} value={g.note} onChange={(e) => onChange({ ...g, note: e.target.value })} className="field" placeholder="e.g. Measurements in cm, allow 1–2 cm." />
      <p className="mt-2 text-xs text-muted">“Fits up to” is the heaviest weight for each size; leave the largest size empty. Shoppers who type their weight get the smallest size that fits.</p>
    </section>
  );
}
