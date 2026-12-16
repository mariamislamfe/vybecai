"use client";

import { useEffect, useRef, useState } from "react";
import type { SizeGuide } from "@/db/schema";

/*
 * "Find my size": four quick questions (usual size, does it always fit, how you like clothes
 * to fit, height and weight), then one recommended size with how sure we are and why.
 * It reads the brand's own size chart (the weight each size is made for) when there is one.
 * Answers can be saved on this device, so the next product shows your size straight away.
 */

export type SizeAnswers = {
  usual: string | null; // the size they usually wear, or null for "not sure"
  always: -1 | 0 | 1; // sometimes a size smaller / always / sometimes a size bigger
  fit: number; // 0 snug … 4 oversized
  height: number; // cm
  weight: number; // kg
};
export type SizeResult = { size: string; sure: number; alt: { size: string; sure: number } | null; why: string[] };

const KEY = "vybe.size";
const LETTERS = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];
const norm = (s: string) => s.trim().toUpperCase().replace(/^2XL$/, "XXL").replace(/^XXXL$/, "3XL");
const FIT = [
  { label: "Snug", shift: -0.5 },
  { label: "Fitted", shift: -0.25 },
  { label: "Regular", shift: 0 },
  { label: "Relaxed", shift: 0.3 },
  { label: "Oversized", shift: 0.6 },
];

export function loadSaved(): SizeAnswers | null {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return a && typeof a.height === "number" && typeof a.weight === "number" ? a : null;
  } catch {
    return null;
  }
}

/** Where a size label sits in this product's size list (matching S/M/L across products too). */
function indexOf(sizes: string[], label: string | null): number | null {
  if (!label) return null;
  const i = sizes.findIndex((s) => norm(s) === norm(label));
  if (i >= 0) return i;
  // a letter size on a product with letter sizes but not that one (e.g. XS on S–XXL): place it by letter order
  const li = LETTERS.indexOf(norm(label));
  const known = sizes.map((s) => LETTERS.indexOf(norm(s)));
  if (li < 0 || known.some((k) => k < 0)) return null;
  if (li < known[0]) return -(known[0] - li);
  return known.length - 1 + (li - known[known.length - 1]);
}

/** Where this weight falls in the brand's chart, as a position between sizes (e.g. 1.3 = a bit above the 2nd size). */
function weightIndex(guide: SizeGuide | null, sizes: string[], kg: number): number | null {
  if (!guide?.rows.some((r) => r.maxKg)) return null;
  const rows = guide.rows;
  let prev = Math.max(35, (rows.find((r) => r.maxKg)?.maxKg ?? 60) - 12);
  for (const [i, r] of rows.entries()) {
    if (r.maxKg === null || kg <= r.maxKg) {
      const span = r.maxKg === null ? 12 : Math.max(1, r.maxKg - prev);
      const within = Math.min(1, Math.max(0, (kg - prev) / span)); // 0 = bottom of the band, 1 = top
      const at = indexOf(sizes, r.size) ?? i;
      return at + (within - 0.5) * 0.8;
    }
    prev = r.maxKg;
  }
  return rows.length - 1;
}

export function recommend(a: SizeAnswers, sizes: string[], guide: SizeGuide | null, brand: string): SizeResult | null {
  if (!sizes.length) return null;
  const why: string[] = [];
  const u = indexOf(sizes, a.usual);
  const w = weightIndex(guide, sizes, a.weight);
  let x: number;
  let doubt = 0;
  if (u !== null && w !== null) {
    const usual = u + a.always * 0.35;
    x = 0.45 * usual + 0.55 * w;
    if (Math.abs(usual - w) > 1.1) doubt = 15;
    why.push(`You usually wear ${a.usual}, and ${brand}'s size chart puts ${a.weight} kg at around ${sizes[Math.max(0, Math.min(sizes.length - 1, Math.round(w)))]}.`);
  } else if (u !== null) {
    x = u + a.always * 0.35;
    doubt = 10;
    why.push(`You usually wear ${a.usual}. ${brand} hasn't given weights for its sizes, so this follows your usual size.`);
  } else if (w !== null) {
    x = w;
    doubt = 5;
    why.push(`${brand}'s size chart puts ${a.weight} kg at around ${sizes[Math.max(0, Math.min(sizes.length - 1, Math.round(w)))]}.`);
  } else {
    return null;
  }
  // tall frames need the length; short ones rarely do
  if (a.height >= 192) x += 0.4;
  else if (a.height >= 185) x += 0.2;
  else if (a.height <= 158) x -= 0.2;
  if (a.height >= 185) why.push(`At ${a.height} cm, a little extra length helps.`);
  x += FIT[a.fit].shift;
  if (a.fit !== 2) why.push(`You like a ${FIT[a.fit].label.toLowerCase()} fit, so we moved ${FIT[a.fit].shift > 0 ? "up" : "down"} a little.`);

  x = Math.max(0, Math.min(sizes.length - 1, x));
  const i = Math.round(x);
  const d = Math.abs(x - i); // 0 = right on a size, 0.5 = exactly between two
  const j = x > i ? i + 1 : x < i ? i - 1 : i + (i + 1 < sizes.length ? 1 : -1);
  const sure = Math.max(45, Math.round(100 - d * 80 - doubt));
  const alt = j >= 0 && j < sizes.length && j !== i ? { size: sizes[j], sure: Math.min(sure - 10, Math.round(20 + d * 100)) } : null;
  if (alt && d > 0.25) why.push(`You're between two sizes: ${alt.size} is worth a look if you want it ${j > i ? "looser" : "closer"}.`);
  return { size: sizes[i], sure, alt, why };
}

export const confidence = (n: number) => (n >= 85 ? "High confidence" : n >= 70 ? "Good match" : "Between two sizes");

/* A scroll wheel for a number, like a phone's date picker. Arrow keys, wheel or drag; the middle row is the value. */
function Wheel({ label, unit, min, max, value, onChange }: { label: string; unit: string; min: number; max: number; value: number; onChange: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const ROW = 40;
  const values = Array.from({ length: max - min + 1 }, (_, k) => min + k);
  const timer = useRef<number | null>(null);
  useEffect(() => {
    const el = ref.current!;
    const target = (value - min) * ROW;
    if (Math.abs(el.scrollTop - target) > 2) el.scrollTo({ top: target });
  }, [value, min]);
  return (
    <div className="flex-1">
      <p id={`${label}-l`} className="mb-2 text-center text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">{label}</p>
      <div className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-1/2 h-10 -translate-y-1/2 rounded-xl border border-line bg-paper" />
        <div
          ref={ref}
          role="spinbutton"
          tabIndex={0}
          aria-labelledby={`${label}-l`}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={`${value} ${unit}`}
          onKeyDown={(e) => {
            const step = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : e.key === "PageUp" ? -5 : e.key === "PageDown" ? 5 : 0;
            if (!step) return;
            e.preventDefault();
            onChange(Math.max(min, Math.min(max, value + step)));
          }}
          onScroll={(e) => {
            const el = e.currentTarget;
            if (timer.current) window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => {
              const n = Math.max(min, Math.min(max, min + Math.round(el.scrollTop / ROW)));
              if (n !== value) onChange(n);
            }, 80);
          }}
          className="relative h-[200px] snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-xl [mask-image:linear-gradient(transparent,#000_30%,#000_70%,transparent)] [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-ink [&::-webkit-scrollbar]:hidden"
          dir="ltr"
        >
          <div style={{ height: 80 }} />
          {values.map((n) => (
            <div key={n} className={`grid h-10 snap-center place-items-center tabular-nums transition-colors ${n === value ? "text-lg font-semibold text-ink" : "text-sm text-muted"}`}>
              {n} {unit}
            </div>
          ))}
          <div style={{ height: 80 }} />
        </div>
      </div>
    </div>
  );
}

export function SizeChartTable({ guide }: { guide: SizeGuide }) {
  const kg = guide.rows.some((r) => r.maxKg);
  return (
    <>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[280px] text-sm" dir="ltr">
          <thead className="bg-paper text-start text-xs text-muted">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-start font-semibold">Size</th>
              {guide.fields.map((f) => <th key={f} scope="col" className="px-3 py-2.5 text-start font-semibold">{f}</th>)}
              {kg && <th scope="col" className="px-3 py-2.5 text-start font-semibold">Weight</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {guide.rows.map((r, i) => (
              <tr key={r.size}>
                <th scope="row" className="px-3 py-2.5 text-start font-semibold">{r.size}</th>
                {r.values.map((v, k) => <td key={k} className="px-3 py-2.5 tabular-nums">{v}</td>)}
                {kg && (
                  <td className="px-3 py-2.5 tabular-nums text-muted">
                    {r.maxKg ? `up to ${r.maxKg} kg` : guide.rows[i - 1]?.maxKg ? `over ${guide.rows[i - 1].maxKg} kg` : "—"}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {guide.note && <p className="mt-2 text-xs text-muted">{guide.note}</p>}
    </>
  );
}

const STEPS = 4;

/** Mount it to open it (as a sheet on phones, a dialog on wider screens); it calls onClose when dismissed. */
export default function SizeFinder({
  tab: initialTab,
  onClose,
  sizes,
  guide,
  brand,
  available,
  onPick,
}: {
  tab: "find" | "chart";
  onClose: () => void;
  sizes: string[];
  guide: SizeGuide | null;
  brand: string;
  available: (size: string) => boolean;
  onPick: (size: string) => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  // saved answers on this device: open straight on the result
  const [initial] = useState(loadSaved);
  const [tab, setTab] = useState(initialTab);
  const [step, setStep] = useState(initial ? 4 : 0); // 0–3 questions, 4 = result
  const [a, setA] = useState<SizeAnswers>(initial ?? { usual: null, always: 0, fit: 2, height: 170, weight: 70 });
  const [usualSet, setUsualSet] = useState(!!initial);
  const [saved, setSaved] = useState(!!initial);

  useEffect(() => {
    const d = dlg.current!;
    if (!d.open) d.showModal();
  }, []);

  const result = step === 4 ? recommend(a, sizes, guide, brand) : null;
  const usualChoices = sizes.every((s) => LETTERS.includes(norm(s))) ? LETTERS.slice(1, 8).map((l) => (l === "XXL" ? "2XL" : l)) : sizes;
  const set = (p: Partial<SizeAnswers>) => setA((x) => ({ ...x, ...p }));

  return (
    <dialog
      ref={dlg}
      onClose={onClose}
      onClick={(e) => e.target === dlg.current && dlg.current.close()}
      aria-labelledby="sf-title"
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-white p-0 text-ink backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:animate-[sheet-up_.4s_var(--ease-out-expo)] md:m-auto md:max-w-[480px] md:rounded-3xl"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 pt-4">
          <h2 id="sf-title" className="sr-only">Your size</h2>
          <div role="tablist" aria-label="Size help" className="flex gap-6">
            {(["find", "chart"] as const).filter((t) => t === "find" || guide?.rows.length).map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`-mb-px min-h-11 border-b-2 pb-2 text-sm font-semibold ${tab === t ? "border-ink" : "border-transparent text-muted"}`}
              >
                {t === "find" ? "Find my size" : "Size chart"}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => dlg.current?.close()} aria-label="Close" className="-me-2 grid size-11 place-items-center rounded-full text-xl hover:bg-paper">×</button>
        </div>

        <div className="overflow-y-auto px-5 pt-5 pb-6">
          {tab === "chart" && guide && <SizeChartTable guide={guide} />}

          {tab === "find" && step < 4 && (
            <div key={step} className="animate-[peek-in_.35s_var(--ease-out-expo)]">
              <div className="mb-6 flex gap-1.5" aria-hidden="true">
                {Array.from({ length: STEPS }, (_, k) => <span key={k} className={`h-1 flex-1 rounded-full transition-colors ${k <= step ? "bg-ink" : "bg-line"}`} />)}
              </div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">Question {step + 1} of {STEPS}</p>

              {step === 0 && (
                <fieldset>
                  <legend className="mt-1 text-2xl font-semibold" style={{ fontStretch: "110%" }}>What size do you usually wear?</legend>
                  <div className="mt-5 grid grid-cols-4 gap-2">
                    {usualChoices.map((s) => (
                      <button key={s} type="button" aria-pressed={usualSet && a.usual === s} onClick={() => { set({ usual: s }); setUsualSet(true); setStep(1); }} className={`min-h-12 rounded-xl border text-sm font-medium transition-colors ${usualSet && a.usual === s ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => { set({ usual: null, always: 0 }); setUsualSet(true); setStep(2); }} className="mt-3 min-h-11 text-sm text-muted underline underline-offset-4 hover:text-ink">
                    Not sure, skip
                  </button>
                </fieldset>
              )}

              {step === 1 && (
                <fieldset>
                  <legend className="mt-1 text-2xl font-semibold" style={{ fontStretch: "110%" }}>Do you always wear {a.usual}?</legend>
                  <div className="mt-5 grid gap-2">
                    {([[-1, "No, sometimes a size smaller"], [0, "Yes, always"], [1, "No, sometimes a size bigger"]] as const).map(([v, t]) => (
                      <button key={v} type="button" aria-pressed={a.always === v} onClick={() => { set({ always: v }); setStep(2); }} className={`min-h-12 rounded-xl border px-4 text-start text-sm transition-colors ${a.always === v ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {step === 2 && (
                <div>
                  <p className="mt-1 text-2xl font-semibold" style={{ fontStretch: "110%" }} id="fit-q">How do you like clothes to fit?</p>
                  <div className="mt-8 px-1">
                    <input
                      type="range"
                      min={0}
                      max={4}
                      step={1}
                      value={a.fit}
                      onChange={(e) => set({ fit: Number(e.target.value) })}
                      aria-labelledby="fit-q"
                      aria-valuetext={FIT[a.fit].label}
                      className="w-full accent-ink"
                      dir="ltr"
                    />
                    <div className="mt-2 flex justify-between text-[11px] font-semibold tracking-[0.14em] text-muted uppercase" dir="ltr" aria-hidden="true">
                      <span>Snug</span><span>Regular</span><span>Loose</span>
                    </div>
                    <p className="mt-5 text-center text-lg font-semibold" aria-live="polite">{FIT[a.fit].label}</p>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <p className="mt-1 text-2xl font-semibold" style={{ fontStretch: "110%" }}>What&apos;s your height and weight?</p>
                  <div className="mt-5 flex gap-3">
                    <Wheel label="Height" unit="cm" min={140} max={210} value={a.height} onChange={(n) => set({ height: n })} />
                    <Wheel label="Weight" unit="kg" min={35} max={180} value={a.weight} onChange={(n) => set({ weight: n })} />
                  </div>
                </div>
              )}

              <div className="mt-8 flex items-center gap-3">
                {step > 0 && (
                  <button type="button" onClick={() => setStep(step === 2 && a.usual === null ? 0 : step - 1)} className="btn btn-ghost min-h-12 px-5">Back</button>
                )}
                {step >= 2 && (
                  <button type="button" onClick={() => setStep(step + 1)} className="btn btn-solid min-h-12 flex-1">
                    {step === 3 ? "Get my size" : "Next"}
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === "find" && step === 4 && (
            <div className="animate-[peek-in_.4s_var(--ease-out-expo)]">
              {result ? (
                <>
                  <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">Your size in this piece</p>
                  <div className="mt-1 flex items-end justify-between gap-4">
                    <p className="font-display text-7xl leading-none" dir="ltr">{result.size}</p>
                    {available(result.size) ? (
                      <button type="button" onClick={() => { onPick(result.size); dlg.current?.close(); }} className="btn btn-solid min-h-12 px-6">
                        Choose {result.size}
                      </button>
                    ) : (
                      <p className="text-sm text-muted">Sold out in this colour</p>
                    )}
                  </div>

                  <ul className="mt-6 space-y-3" aria-label="How sure we are">
                    {[{ size: result.size, sure: result.sure }, ...(result.alt ? [result.alt] : [])].map((r, k) => (
                      <li key={r.size} className="flex items-center gap-3 text-sm" dir="ltr">
                        <span className="w-10 font-semibold">{r.size}</span>
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper">
                          <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${r.sure}%`, background: k === 0 ? "var(--color-ink)" : "#bdb9a6" }} />
                        </span>
                        <span className="w-10 text-end tabular-nums text-muted">{r.sure}%</span>
                      </li>
                    ))}
                  </ul>
                  <p className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${result.sure >= 85 ? "bg-ok/10 text-ok" : result.sure >= 70 ? "bg-sand text-ink" : "bg-pink/15 text-pink-deep"}`}>
                    {confidence(result.sure)}
                  </p>
                  <div className="mt-4 space-y-1.5 text-sm leading-relaxed text-muted">
                    {result.why.map((w) => <p key={w}>{w}</p>)}
                  </div>
                  {result.alt && !available(result.size) && available(result.alt.size) && (
                    <button type="button" onClick={() => { onPick(result.alt!.size); dlg.current?.close(); }} className="btn btn-ghost mt-4 min-h-12 w-full">
                      Choose {result.alt.size} instead
                    </button>
                  )}

                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-sm">
                    <button type="button" onClick={() => setStep(0)} className="min-h-11 underline-offset-4 hover:underline">↺ Redo quiz</button>
                    {saved ? (
                      <button
                        type="button"
                        onClick={() => { localStorage.removeItem(KEY); setSaved(false); }}
                        className="ms-auto min-h-11 text-muted underline-offset-4 hover:underline"
                      >
                        Forget my details
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => { localStorage.setItem(KEY, JSON.stringify(a)); setSaved(true); window.dispatchEvent(new Event("vybe-size")); }}
                        className="ms-auto min-h-11 font-semibold underline-offset-4 hover:underline"
                      >
                        Save my size
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted">{saved ? "Saved on this device only. We'll show your size on every piece." : "Saved on this device only, never sent to us."}</p>
                </>
              ) : (
                <>
                  <p className="text-lg font-semibold">We need a bit more to go on.</p>
                  <p className="mt-2 text-sm text-muted">{brand} hasn&apos;t given weights for its sizes, so tell us the size you usually wear.</p>
                  <button type="button" onClick={() => setStep(0)} className="btn btn-solid mt-5 min-h-12 w-full">Start again</button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
