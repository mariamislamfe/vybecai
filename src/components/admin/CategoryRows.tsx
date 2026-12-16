"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
import { deleteCategory, moveCategory, saveCategory } from "@/app/admin/(panel)/categories/actions";
import { BAG_SWATCHES, defaultBagColor, lookFor } from "@/components/store/categoryLook";

/** Sends the form without React's automatic reset, so a rejected save keeps what was typed. */
const keep = (action: (fd: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  startTransition(() => action(fd));
};

type Cat = { id: string; name: string; tagline: string; color: string | null; active: boolean; slug: string; products: number; brands: number };

/** The colour of the category's bag on the home page: a colour picker, the brand palette as quick picks,
 *  and "Default" to go back to the VYBECAI colour. Shows a small bag in the chosen colour. */
function BagColour({ id, slug, index, color }: { id: string; slug: string; index: number; color: string | null }) {
  const [value, setValue] = useState(color ?? defaultBagColor(slug, index));
  const [auto, setAuto] = useState(!color);
  const shown = auto ? defaultBagColor(slug, index) : value;
  const look = lookFor(slug, index, auto ? null : value);
  return (
    <fieldset className="mt-4 border-t border-line pt-4">
      <legend className="label float-start me-4 mb-0 pt-2.5">Bag colour</legend>
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden="true" className="grid h-11 w-10 place-items-end rounded-[3px] border border-line pb-1.5 text-center text-[7px] font-bold tracking-widest" style={{ background: look.bg, color: look.text, boxShadow: `inset 0 3px 0 ${look.cord}` }}>
          <span className="w-full">VY</span>
        </span>
        <input type="hidden" name="colorAuto" value={auto ? "on" : ""} />
        <input
          id={`col-${id}`}
          type="color"
          name="color"
          value={shown}
          onChange={(e) => { setValue(e.target.value); setAuto(false); }}
          className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-white p-1"
          aria-label="Pick any bag colour"
        />
        {BAG_SWATCHES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => { setValue(s); setAuto(false); }}
            aria-label={`Bag colour ${s}`}
            aria-pressed={!auto && value === s}
            className="grid size-11 place-items-center rounded-full"
          >
            <span className={`size-7 rounded-full border ${!auto && value === s ? "border-ink ring-2 ring-ink ring-offset-2" : "border-line"}`} style={{ background: s }} />
          </button>
        ))}
        <button type="button" onClick={() => setAuto(true)} aria-pressed={auto} className={`min-h-11 rounded-full border px-4 text-xs ${auto ? "border-ink bg-ink text-white" : "border-line"}`}>
          Default
        </button>
        <span className="text-xs text-muted" dir="ltr">{shown}</span>
      </div>
    </fieldset>
  );
}

function Row({ c, index, first, last }: { c: Cat; index: number; first: boolean; last: boolean }) {
  const [s, action, pending] = useActionState(saveCategory, null);
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <li className="rounded-2xl border border-line bg-white p-4">
      <form onSubmit={keep(action)} className="grid grid-cols-1 gap-3 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.6fr)_auto_auto] md:items-end">
        <div className="flex gap-1 md:flex-col">
          <button type="button" disabled={first || busy} onClick={() => start(() => moveCategory(c.id, -1))} className="grid size-11 place-items-center rounded-lg border border-line disabled:opacity-30" aria-label={`Move ${c.name} up`}>↑</button>
          <button type="button" disabled={last || busy} onClick={() => start(() => moveCategory(c.id, 1))} className="grid size-11 place-items-center rounded-lg border border-line disabled:opacity-30" aria-label={`Move ${c.name} down`}>↓</button>
        </div>
        <input type="hidden" name="id" value={c.id} />
        <div><label className="label" htmlFor={`n-${c.id}`}>Name</label><input id={`n-${c.id}`} name="name" defaultValue={c.name} required maxLength={40} className="field" /></div>
        <div><label className="label" htmlFor={`t-${c.id}`}>Tagline</label><input id={`t-${c.id}`} name="tagline" defaultValue={c.tagline} maxLength={120} className="field" /></div>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={c.active} className="size-5 accent-ink" /> Visible</label>
        <button disabled={pending} className="btn btn-solid min-h-11">{pending ? "…" : "Save"}</button>
        <div className="md:col-span-5"><BagColour id={c.id} slug={c.slug} index={index} color={c.color} /></div>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>{c.brands} brands · {c.products} products · /c/{c.slug}</span>
        <button
          type="button"
          disabled={busy}
          className="ms-auto min-h-11 text-bad underline-offset-4 hover:underline"
          onClick={() => {
            if (!confirm(`Delete the “${c.name}” category? This can't be undone.`)) return;
            start(async () => {
              const r = await deleteCategory(c.id);
              setErr(r.error ?? null);
            });
          }}
        >
          Delete
        </button>
      </div>
      {(s?.error || err) && <p role="alert" className="mt-2 text-sm text-bad">{s?.error || err}</p>}
      {s?.ok && <p role="status" className="mt-2 text-sm text-ok">{s.ok}</p>}
    </li>
  );
}

export default function CategoryRows({ cats }: { cats: Cat[] }) {
  const [s, action, pending] = useActionState(saveCategory, null);
  return (
    <>
      <ul className="space-y-3">
        {cats.map((c, i) => <Row key={c.id + c.name + c.active + c.color} c={c} index={i} first={i === 0} last={i === cats.length - 1} />)}
      </ul>
      <form action={action} className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-dashed border-line p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto_auto] md:items-end">
        <div><label className="label" htmlFor="nc-name">New category</label><input id="nc-name" name="name" required maxLength={40} className="field" placeholder="e.g. Accessories" /></div>
        <div><label className="label" htmlFor="nc-tag">Tagline</label><input id="nc-tag" name="tagline" maxLength={120} className="field" /></div>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked className="size-5 accent-ink" /> Visible</label>
        <button disabled={pending} className="btn btn-ghost min-h-11">{pending ? "Adding…" : "+ Add"}</button>
        {s?.error && <p role="alert" className="text-sm text-bad md:col-span-4">{s.error}</p>}
        {s?.ok && <p role="status" className="text-sm text-ok md:col-span-4">{s.ok}</p>}
      </form>
    </>
  );
}
