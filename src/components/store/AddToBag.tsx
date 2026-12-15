"use client";

import { useState } from "react";
import Image from "next/image";
import type { SizeGuide } from "@/db/schema";
import { egp } from "@/lib/format";
import { trackAddToCart } from "@/lib/pixels-client";
import { useCart } from "./CartProvider";
import { useOption } from "./ProductOptions";

type Variant = { id: string; name: string; option2: string | null; price: number; stock: number };

/* A few common colour names, for a swatch when a colour has no photo of its own. */
const SWATCH: Record<string, string> = {
  black: "#121212", white: "#f6f5f1", grey: "#8e8e8a", gray: "#8e8e8a", navy: "#1f2a44", "royal blue": "#2451c4",
  burgundy: "#6b1b2a", brown: "#5b3a29", olive: "#5f5d33", beige: "#d9c9ab", cream: "#efe7d4", pink: "#f675b4",
  red: "#b3202a", green: "#2f5d3a", blue: "#2c5aa0", "grey wash": "#9a9a94", "black & white": "linear-gradient(135deg,#121212 50%,#f6f5f1 50%)",
};
const LOW = 3;

/*
 * Choosing options as a short quiz: one question at a time ("Which colour?", then
 * "Your size?"), each answer folding into a one-line summary you can change. The size
 * step has the size chart and a "find my size" by weight right under it.
 */
export default function AddToBag({
  product,
  variants,
  optionName,
  option2Name,
  sizeGuide,
  optionPhotos,
  brand,
  image,
  compareAt,
}: {
  product: { id: string; slug: string; name: string };
  variants: Variant[];
  optionName: string;
  option2Name: string | null;
  sizeGuide: SizeGuide | null;
  optionPhotos: Record<string, string>;
  brand: { name: string; accent: string };
  image: string | null;
  compareAt: number | null;
}) {
  const { add, setOpen, items } = useCart();
  const { option1: o1, setOption1 } = useOption();

  const values1 = [...new Set(variants.map((v) => v.name))];
  const hasO2 = !!option2Name && variants.some((v) => v.option2);
  const values2 = hasO2 ? [...new Set(variants.map((v) => v.option2).filter(Boolean) as string[])] : [];
  const ask1 = values1.length > 1;

  const [o2, setO2] = useState<string | null>(null);
  const [editing, setEditing] = useState<1 | 2 | null>(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [guide, setGuide] = useState<"chart" | "fit" | null>(null);

  const pick1 = ask1 ? o1 : values1[0];
  const pick2 = hasO2 ? (values2.length === 1 ? values2[0] : o2) : null;
  const v = variants.find((x) => x.name === pick1 && (hasO2 ? x.option2 === pick2 : true)) ?? null;

  const stock1 = (val: string) => variants.filter((x) => x.name === val).reduce((n, x) => n + Math.max(0, x.stock), 0);
  const stock2 = (val: string) => variants.find((x) => x.name === pick1 && x.option2 === val)?.stock ?? 0;
  const allSoldOut = variants.every((x) => x.stock <= 0);

  // which question is open: the first one not answered yet (or the one being changed)
  const step: 1 | 2 | 3 = editing ?? (ask1 && !pick1 ? 1 : hasO2 && values2.length > 1 && !pick2 ? 2 : 3);
  const questions = (ask1 ? 1 : 0) + (hasO2 && values2.length > 1 ? 1 : 0);
  const stepNo = step === 1 ? 1 : step === 2 ? (ask1 ? 2 : 1) : questions;

  const inBag = v ? (items.find((i) => i.variantId === v.id)?.quantity ?? 0) : 0;
  const maxQty = v ? Math.max(0, Math.min(20, v.stock) - inBag) : 0;
  const prices = variants.map((x) => x.price);
  const price = v?.price ?? Math.min(...prices);
  const from = !v && new Set(prices).size > 1;

  function choose1(val: string) {
    setOption1(val);
    // keep the size if it exists in the new colour
    if (o2 && !variants.some((x) => x.name === val && x.option2 === o2 && x.stock > 0)) setO2(null);
    setEditing(null);
    setError(null);
    setQty(1);
  }
  function choose2(val: string) {
    setO2(val);
    setEditing(null);
    setError(null);
    setQty(1);
  }

  function onAdd() {
    if (!v) {
      setError(step === 1 ? `Choose a ${optionName.toLowerCase()} first.` : `Choose a ${(option2Name ?? "size").toLowerCase()} first.`);
      return;
    }
    if (maxQty <= 0) {
      setError(inBag ? `You already have all ${v.stock} available in your bag.` : "This option is sold out.");
      return;
    }
    const n = Math.min(qty, maxQty);
    add(v.id, n, {
      productName: product.name,
      productSlug: product.slug,
      variantName: v.option2 ? `${v.name} / ${v.option2}` : v.name,
      optionName: v.option2 && option2Name ? `${optionName} / ${option2Name}` : optionName,
      brandName: brand.name,
      brandAccent: brand.accent,
      image: optionPhotos[v.name] ?? image,
      unitPrice: v.price,
    });
    trackAddToCart({ id: product.id, name: product.name, price: v.price, quantity: n });
    setError(null);
    setQty(1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
    setOpen(true);
  }

  const summary = (n: 1 | 2, label: string, value: string) => (
    <div className="flex min-h-12 items-center justify-between gap-3 border-b border-line py-2 text-sm animate-[peek-in_.4s_var(--ease-out-expo)]">
      <span className="text-muted">{label}</span>
      <span className="flex items-center gap-3">
        <span className="font-semibold">{value}</span>
        <button type="button" onClick={() => setEditing(n)} className="min-h-11 px-1 text-xs font-semibold tracking-[0.14em] text-muted uppercase underline-offset-4 hover:text-ink hover:underline">
          Change
        </button>
      </span>
    </div>
  );

  return (
    <div>
      <p className="flex items-baseline gap-3 text-2xl font-medium" dir="ltr">
        {from && <span className="text-sm text-muted">from</span>}
        {egp(price)}
        {compareAt && compareAt > price && <span className="text-base text-muted line-through">{egp(compareAt)}</span>}
      </p>

      {questions > 0 && !allSoldOut && (
        <div className="mt-8">
          {/* progress */}
          <div className="mb-4 flex items-center gap-3" aria-hidden="true">
            {Array.from({ length: questions + 1 }, (_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i < (step === 3 ? questions + 1 : stepNo) ? "bg-ink" : "bg-line"}`} />
            ))}
          </div>

          {/* question 1 */}
          {ask1 && step !== 1 && pick1 && summary(1, optionName, pick1)}
          {ask1 && step === 1 && (
            <fieldset className="animate-[peek-in_.45s_var(--ease-out-expo)]">
              <legend className="mb-1 text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">Question {stepNo} of {questions}</legend>
              <p className="text-2xl font-semibold" style={{ fontStretch: "110%" }}>Which {optionName.toLowerCase()}?</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {values1.map((val) => {
                  const out = stock1(val) <= 0;
                  const photo = optionPhotos[val];
                  const sw = SWATCH[val.toLowerCase()];
                  return (
                    <button
                      key={val}
                      type="button"
                      disabled={out}
                      aria-pressed={pick1 === val}
                      onClick={() => choose1(val)}
                      className={`flex min-h-12 items-center gap-2.5 rounded-full border py-1 ps-1 pe-4 text-sm transition-colors ${
                        pick1 === val ? "border-ink bg-ink text-white" : "border-line hover:border-ink"
                      } ${out ? "cursor-not-allowed opacity-50" : ""} ${!photo && !sw ? "ps-4" : ""}`}
                    >
                      {photo ? (
                        <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-paper">
                          <Image src={photo} alt="" fill sizes="40px" className="object-cover" />
                        </span>
                      ) : sw ? (
                        <span className="size-7 shrink-0 rounded-full border border-black/10" style={{ background: sw }} aria-hidden="true" />
                      ) : null}
                      <span className={out ? "line-through" : ""}>{val}</span>
                      {out && <span className="sr-only"> (sold out)</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* question 2: size, with the chart and "find my size" */}
          {hasO2 && values2.length > 1 && step === 3 && pick2 && summary(2, option2Name!, pick2)}
          {hasO2 && values2.length > 1 && step === 2 && (
            <fieldset className="mt-2 animate-[peek-in_.45s_var(--ease-out-expo)]">
              <legend className="mb-1 text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">Question {stepNo} of {questions}</legend>
              <p className="text-2xl font-semibold" style={{ fontStretch: "110%" }}>Your {option2Name!.toLowerCase()}?</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {values2.map((val) => {
                  const s = stock2(val);
                  const out = s <= 0;
                  return (
                    <button
                      key={val}
                      type="button"
                      disabled={out}
                      aria-pressed={pick2 === val}
                      onClick={() => choose2(val)}
                      className={`relative min-h-12 min-w-14 rounded-full border px-4 text-sm font-medium transition-colors ${
                        pick2 === val ? "border-ink bg-ink text-white" : "border-line hover:border-ink"
                      } ${out ? "cursor-not-allowed text-muted line-through opacity-50" : ""}`}
                    >
                      {val}
                      {out && <span className="sr-only"> (sold out)</span>}
                      {!out && s <= LOW && <span className="absolute -top-1.5 -end-1 rounded-full bg-pink px-1.5 text-[9px] leading-4 font-bold text-ink">{s} left</span>}
                    </button>
                  );
                })}
              </div>

              {sizeGuide && sizeGuide.rows.length > 0 && (
                <div className="mt-5">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" aria-expanded={guide === "fit"} onClick={() => setGuide(guide === "fit" ? null : "fit")} className={`min-h-11 rounded-full border px-4 text-xs font-semibold tracking-[0.12em] uppercase ${guide === "fit" ? "border-ink" : "border-line"}`}>
                      Find my size
                    </button>
                    <button type="button" aria-expanded={guide === "chart"} onClick={() => setGuide(guide === "chart" ? null : "chart")} className={`min-h-11 rounded-full border px-4 text-xs font-semibold tracking-[0.12em] uppercase ${guide === "chart" ? "border-ink" : "border-line"}`}>
                      Size chart
                    </button>
                  </div>
                  {guide === "fit" && <FitFinder guide={sizeGuide} available={(sz) => stock2(sz) > 0} onPick={choose2} />}
                  {guide === "chart" && <SizeChart guide={sizeGuide} />}
                </div>
              )}
            </fieldset>
          )}
        </div>
      )}

      {!ask1 && !hasO2 && values1[0] && values1[0] !== "Default" && (
        <p className="mt-6 text-sm"><span className="text-muted">{optionName}: </span><span className="font-semibold">{values1[0]}</span></p>
      )}

      {(step === 3 || allSoldOut) && (
        <div className="animate-[peek-in_.45s_var(--ease-out-expo)]">
          {v && v.stock > 0 && v.stock <= LOW && <p className="mt-6 text-sm font-medium text-pink-deep">Only {v.stock} left</p>}
          <div className="mt-6 flex gap-3">
            <div className="inline-flex items-center rounded-full border border-line" role="group" aria-label="Quantity">
              <button type="button" className="grid size-12 place-items-center text-lg disabled:opacity-30" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)}>−</button>
              <span className="w-6 text-center tabular-nums" aria-live="polite">{qty}</span>
              <button type="button" className="grid size-12 place-items-center text-lg disabled:opacity-30" aria-label="Increase quantity" disabled={v ? qty >= maxQty : qty >= 20} onClick={() => setQty((q) => q + 1)}>+</button>
            </div>
            <button type="button" onClick={onAdd} disabled={allSoldOut} className="btn btn-solid flex-1">
              {allSoldOut ? "Sold out" : added ? "Added ✓" : "Add to bag"}
            </button>
          </div>
        </div>
      )}
      <p role="alert" className="mt-3 min-h-5 text-sm text-bad">{error}</p>
      {inBag > 0 && !error && <p className="text-xs text-muted">{inBag} already in your bag.</p>}
    </div>
  );
}

function SizeChart({ guide }: { guide: SizeGuide }) {
  return (
    <div className="mt-4 animate-[peek-in_.4s_var(--ease-out-expo)]">
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[280px] text-sm" dir="ltr">
          <thead className="bg-paper text-start text-xs text-muted">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-start font-semibold">Size</th>
              {guide.fields.map((f) => <th key={f} scope="col" className="px-3 py-2.5 text-start font-semibold">{f}</th>)}
              {guide.rows.some((r) => r.maxKg) && <th scope="col" className="px-3 py-2.5 text-start font-semibold">Weight</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {guide.rows.map((r, i) => (
              <tr key={r.size}>
                <th scope="row" className="px-3 py-2.5 text-start font-semibold">{r.size}</th>
                {r.values.map((v, k) => <td key={k} className="px-3 py-2.5 tabular-nums">{v}</td>)}
                {guide.rows.some((x) => x.maxKg) && (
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
    </div>
  );
}

/* "Find my size": the smallest size made for your weight, from the brand's own chart. */
function FitFinder({ guide, available, onPick }: { guide: SizeGuide; available: (size: string) => boolean; onPick: (size: string) => void }) {
  const [kg, setKg] = useState("");
  const bands = guide.rows.filter((r) => r.maxKg !== null || r === guide.rows.at(-1));
  if (!guide.rows.some((r) => r.maxKg)) return <p className="mt-4 text-sm text-muted">This brand hasn&apos;t given weight ranges. Use the size chart.</p>;
  const w = Number(kg);
  const valid = kg !== "" && w >= 30 && w <= 250;
  const fit = valid ? (bands.find((r) => r.maxKg !== null && w <= r.maxKg) ?? guide.rows.at(-1)!) : null;
  return (
    <div className="mt-4 rounded-2xl bg-paper p-4 animate-[peek-in_.4s_var(--ease-out-expo)]">
      <label htmlFor="fit-kg" className="text-sm font-semibold">Your weight?</label>
      <div className="mt-2 flex items-center gap-2">
        <input
          id="fit-kg"
          inputMode="numeric"
          dir="ltr"
          maxLength={3}
          value={kg}
          onChange={(e) => setKg(e.target.value.replace(/\D/g, ""))}
          placeholder="75"
          className="field w-24 text-start"
        />
        <span className="text-sm text-muted">kg</span>
      </div>
      {fit && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            We&apos;d go with <strong className="text-base">{fit.size}</strong>
            {!available(fit.size) && <span className="text-muted"> (sold out in this colour)</span>}
          </p>
          {available(fit.size) && (
            <button type="button" onClick={() => onPick(fit.size)} className="btn btn-solid min-h-11 px-5 text-xs">
              Choose {fit.size}
            </button>
          )}
        </div>
      )}
      {kg !== "" && !valid && <p className="mt-2 text-xs text-muted">Enter your weight in kilograms.</p>}
      <p className="mt-2 text-xs text-muted">Based on {"the brand's"} size chart. Between two sizes? Size up for a looser fit.</p>
    </div>
  );
}
