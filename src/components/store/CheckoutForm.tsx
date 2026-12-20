"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { egp } from "@/lib/format";
import { trackInitiateCheckout } from "@/lib/pixels-client";
import { useCart } from "./CartProvider";
import { useQuote } from "./useQuote";

type Customer = { name: string; email: string; phone: string; governorate: string; city: string; address: string };

export default function CheckoutForm({ governorates, customer }: { governorates: string[]; customer: Customer | null }) {
  const router = useRouter();
  const { items, ready, clear } = useCart();
  // the discount code: what's typed, and what's been applied (checked by the server with the bag)
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState("");
  const { quote, loading: quoting, error: quoteError } = useQuote(true, code);
  const applied = quote?.coupon ?? null;
  const codeError = code ? (quote?.couponError ?? (quoteError && !quoting ? quoteError : null)) : null;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [createAccount, setCreateAccount] = useState(false);
  // one key per checkout attempt: a double click or a retry after a dropped connection returns the same order
  const idemKey = useRef<string>("");
  const tracked = useRef(false);
  const placed = useRef(false);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!idemKey.current) idemKey.current = crypto.randomUUID();
  }, []);

  useEffect(() => {
    if (tracked.current || !quote || !quote.lines.length) return;
    tracked.current = true;
    trackInitiateCheckout(
      quote.lines.map((l) => ({ id: l.productId, name: l.productName, price: l.unitPrice, quantity: l.quantity })),
      quote.total,
    );
  }, [quote]);

  // an empty bag can't check out (but don't bounce right after placing the order)
  useEffect(() => {
    if (ready && items.length === 0 && !placed.current) router.replace("/cart");
  }, [ready, items.length, router]);

  const blocked = !!quote?.lines.some((l) => l.issue);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // state updates are async; a ref blocks the second click of a double click immediately
    if (inFlight.current) return;
    inFlight.current = true;
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => (fd.get(k)?.toString() ?? "").trim();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idemKey.current,
          lines: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          name: get("name"),
          phone: get("phone"),
          email: get("email") || undefined,
          governorate: get("governorate"),
          city: get("city"),
          address: get("address"),
          notes: get("notes") || undefined,
          code: applied?.code,
          createAccount: !customer && createAccount ? true : undefined,
          password: !customer && createAccount ? (fd.get("password")?.toString() ?? "") : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "We couldn't place your order. Please try again.");
        setFieldErrors(data.fieldErrors || {});
        if (data.code === "stock") router.refresh();
        if (data.code === "coupon") setCode("");
        setSubmitting(false);
        inFlight.current = false;
        const first = Object.keys(data.fieldErrors || {})[0];
        if (first) document.getElementById(`f-${first}`)?.focus();
        return;
      }
      placed.current = true;
      clear();
      router.replace(`/order/${encodeURIComponent(data.number)}?t=${encodeURIComponent(data.token)}`);
    } catch {
      setError("Connection lost. Check your internet and press Place order again — you won't be charged twice.");
      setSubmitting(false);
      inFlight.current = false;
    }
  }

  const f = (name: string) => ({
    id: `f-${name}`,
    name,
    "aria-invalid": fieldErrors[name] ? true : undefined,
    "aria-describedby": fieldErrors[name] ? `e-${name}` : undefined,
  });
  const err = (name: string) =>
    fieldErrors[name] ? <p id={`e-${name}`} className="mt-1.5 text-xs text-bad">{fieldErrors[name]}</p> : null;

  return (
    <div className="wrap pt-[100px] md:pt-[120px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-[clamp(34px,9vw,96px)]">Checkout</h1>
        {!customer && (
          <p className="pb-3 text-sm text-muted">
            Have an account? <Link href="/account?next=/checkout" className="link-underline text-ink">Sign in</Link> — or just continue as a guest.
          </p>
        )}
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
        <div className="space-y-10">
          <fieldset className="space-y-5">
            <legend className="eyebrow mb-5 text-muted">1 · Contact</legend>
            <div>
              <label className="label" htmlFor="f-name">Full name</label>
              <input {...f("name")} autoComplete="name" required maxLength={80} defaultValue={customer?.name} className="field" />
              {err("name")}
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="f-phone">Mobile number</label>
                <input {...f("phone")} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" required maxLength={16} placeholder="01x xxxx xxxx" defaultValue={customer?.phone} className="field text-start" />
                {err("phone")}
              </div>
              <div>
                <label className="label" htmlFor="f-email">
                  Email <span className="font-normal text-muted normal-case">{createAccount ? "(needed for your account)" : "(optional)"}</span>
                </label>
                <input {...f("email")} type="email" dir="ltr" autoComplete="email" maxLength={120} defaultValue={customer?.email} className="field text-start" />
                {err("email")}
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-5">
            <legend className="eyebrow mb-5 text-muted">2 · Delivery address</legend>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="f-governorate">Governorate</label>
                <select {...f("governorate")} required defaultValue={customer?.governorate || ""} className="field">
                  <option value="" disabled>Choose…</option>
                  {governorates.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                {err("governorate")}
              </div>
              <div>
                <label className="label" htmlFor="f-city">City / area</label>
                <input {...f("city")} autoComplete="address-level2" required maxLength={60} defaultValue={customer?.city} className="field" />
                {err("city")}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="f-address">Street, building, floor, apartment</label>
              <textarea {...f("address")} autoComplete="street-address" required maxLength={300} rows={3} defaultValue={customer?.address} className="field" />
              {err("address")}
            </div>
            <div>
              <label className="label" htmlFor="f-notes">Notes for the courier <span className="font-normal text-muted normal-case">(optional)</span></label>
              <input {...f("notes")} maxLength={500} className="field" />
            </div>
          </fieldset>

          <fieldset>
            <legend className="eyebrow mb-5 text-muted">3 · Payment</legend>
            <div className="flex items-center gap-4 rounded-2xl border border-ink p-5">
              <span className="grid size-5 place-items-center rounded-full border-2 border-ink"><span className="size-2 rounded-full bg-ink" /></span>
              <div>
                <p className="text-sm font-medium">Cash on delivery</p>
                <p className="text-xs text-muted">Pay when your order arrives. Each brand ships its part.</p>
              </div>
            </div>
          </fieldset>

          {!customer && (
            <fieldset className="rounded-2xl bg-paper p-5">
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" checked={createAccount} onChange={(e) => setCreateAccount(e.target.checked)} className="size-5 accent-ink" />
                <span className="text-sm">
                  <span className="font-medium">Save my details for next time</span>
                  <span className="text-muted"> — optional, creates an account</span>
                </span>
              </label>
              {createAccount && (
                <div className="mt-4">
                  <label className="label" htmlFor="f-password">Choose a password</label>
                  <input {...f("password")} type="password" autoComplete="new-password" minLength={8} maxLength={200} className="field" />
                  <p className="mt-1.5 text-xs text-muted">At least 8 characters.</p>
                  {err("password")}
                </div>
              )}
            </fieldset>
          )}
        </div>

        {/* summary */}
        <aside className="h-fit rounded-3xl border border-line p-6 lg:sticky lg:top-24" aria-label="Order summary">
          <p className="eyebrow mb-5 text-muted">Your order</p>
          {!quote ? (
            <div className="h-40 animate-pulse rounded-2xl bg-paper" />
          ) : (
            <>
              <ul className="max-h-[42vh] space-y-4 overflow-y-auto pe-1">
                {quote.lines.map((l) => (
                  <li key={l.variantId} className="flex gap-3">
                    <span className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden rounded-lg bg-paper">
                      {l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />}
                      <span className="absolute end-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] leading-5 text-white">{l.quantity}</span>
                    </span>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-medium">{l.productName}</p>
                      <p className="text-xs text-muted">{l.brandName} · {l.variantName}</p>
                      {l.issue && <p className="text-xs text-bad">{l.issue === "reduced" ? `Only ${l.stock} left` : "Sold out"}</p>}
                    </div>
                    <p className="text-sm whitespace-nowrap" dir="ltr">{egp(l.unitPrice * l.quantity)}</p>
                  </li>
                ))}
              </ul>
              <dl className="mt-6 space-y-2 border-t border-line pt-5 text-sm">
                <div className="flex justify-between"><dt>Subtotal</dt><dd dir="ltr">{egp(quote.subtotal)}</dd></div>
                {applied && quote.discount > 0 && (
                  <div className="flex justify-between text-ok"><dt>Code <span dir="ltr">{applied.code}</span></dt><dd dir="ltr">−{egp(quote.discount)}</dd></div>
                )}
                <div className="flex justify-between"><dt>Delivery</dt><dd dir="ltr">{quote.shipping === 0 ? "Free" : egp(quote.shipping)}</dd></div>
                <div className="flex justify-between pt-3 text-base font-semibold"><dt>Total</dt><dd dir="ltr">{egp(quote.total)}</dd></div>
              </dl>

              {/* discount code */}
              <div className="mt-5 border-t border-line pt-5">
                {applied ? (
                  <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-ok/10 px-4 text-sm">
                    <span><span className="font-semibold" dir="ltr">{applied.code}</span> <span className="text-muted">· {applied.label}</span></span>
                    <button type="button" onClick={() => { setCode(""); setCodeInput(""); }} className="min-h-11 text-xs underline">Remove</button>
                  </div>
                ) : (
                  <div>
                    <label className="label" htmlFor="f-code">Discount code <span className="font-normal text-muted normal-case">(optional)</span></label>
                    <div className="flex gap-2">
                      <input
                        id="f-code"
                        value={codeInput}
                        onChange={(e) => setCodeInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            if (codeInput.trim()) setCode(codeInput.trim());
                          }
                        }}
                        maxLength={30}
                        dir="ltr"
                        autoCapitalize="characters"
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={codeError ? true : undefined}
                        aria-describedby={codeError ? "e-code" : undefined}
                        className="field min-w-0 flex-1 text-start uppercase"
                      />
                      <button type="button" disabled={!codeInput.trim() || (quoting && !!code)} onClick={() => setCode(codeInput.trim())} className="btn btn-ghost min-h-11 shrink-0 px-5">
                        {quoting && code ? "…" : "Apply"}
                      </button>
                    </div>
                    {codeError && <p id="e-code" role="alert" className="mt-1.5 text-xs text-bad">{codeError}</p>}
                  </div>
                )}
              </div>
            </>
          )}
          {error && (
            <p role="alert" className="mt-5 rounded-xl bg-bad/10 p-3 text-sm text-bad">
              {error} {blocked && <Link href="/cart" className="underline">Review bag</Link>}
            </p>
          )}
          <button type="submit" disabled={submitting || !quote || blocked || !quote.lines.length} className="btn btn-solid mt-6 w-full">
            {submitting ? "Placing order…" : quote ? `Place order · ${egp(quote.total)}` : "Place order"}
          </button>
          <p className="mt-3 text-center text-xs text-muted">Totals are confirmed by our server when you order.</p>
        </aside>
      </form>
    </div>
  );
}
