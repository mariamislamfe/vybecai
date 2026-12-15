"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveSections } from "@/app/admin/(panel)/brands/actions";

type Row = { key: string; id?: string; name: string; count: number };

/* The brand's own sections, e.g. Women / Men / Unisex. Shoppers filter the brand page by them. */
export default function BrandSections({ brandId, initial }: { brandId: string; initial: { id: string; name: string; count: number }[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(initial.map((x) => ({ ...x, key: x.id })));
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  const [pending, start] = useTransition();
  const n = useRef(0);
  const busy = useRef(false);
  const move = (i: number, d: number) => setRows((p) => { const c = [...p]; const [x] = c.splice(i, 1); c.splice(i + d, 0, x); return c; });

  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 className="eyebrow text-muted">Sections inside this brand</h2>
      <p className="mt-2 text-sm text-muted">
        Shoppers filter the brand page by these, e.g. Women / Men / Unisex, or Hoodies / Tees. Pick a product&apos;s section on the product page. Empty sections stay hidden.
      </p>
      <ul className="mt-4 space-y-2">
        {rows.map((r, i) => (
          <li key={r.key} className="flex items-center gap-2">
            <input
              aria-label={`Section ${i + 1} name`}
              maxLength={30}
              value={r.name}
              onChange={(e) => setRows((p) => p.map((x) => (x.key === r.key ? { ...x, name: e.target.value } : x)))}
              className="field min-w-0 flex-1 py-2"
            />
            <span className="w-20 shrink-0 text-xs text-muted">{r.id ? `${r.count} product${r.count === 1 ? "" : "s"}` : "new"}</span>
            <button type="button" className="grid size-11 place-items-center rounded-lg hover:bg-paper disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${r.name || "section"} up`}>↑</button>
            <button type="button" className="grid size-11 place-items-center rounded-lg hover:bg-paper disabled:opacity-30" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${r.name || "section"} down`}>↓</button>
            <button
              type="button"
              className="grid size-11 place-items-center rounded-lg text-bad hover:bg-bad/10"
              aria-label={`Remove ${r.name || "section"}`}
              onClick={() => {
                if (r.count && !confirm(`Remove “${r.name}”? Its ${r.count} product(s) stay in the store, under “All”.`)) return;
                setRows((p) => p.filter((x) => x.key !== r.key));
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="mt-3 min-h-11 text-sm font-medium underline underline-offset-4" onClick={() => setRows((p) => [...p, { key: `n${++n.current}`, name: "", count: 0 }])}>
        + Add section
      </button>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending}
          className="btn btn-solid"
          onClick={() => {
            if (busy.current) return;
            busy.current = true;
            setMsg(null);
            start(async () => {
              const r = await saveSections({ brandId, items: rows.map((x) => ({ id: x.id, name: x.name })) });
              busy.current = false;
              setMsg(r);
              if (r.ok) router.refresh();
            });
          }}
        >
          {pending ? "Saving…" : "Save sections"}
        </button>
        {msg?.error && <p role="alert" className="text-sm text-bad">{msg.error}</p>}
        {msg?.ok && <p role="status" className="text-sm text-ok">{msg.ok}</p>}
      </div>
    </section>
  );
}
