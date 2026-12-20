"use client";

import { startTransition, useActionState, useEffect, useRef, useState, useTransition } from "react";
import { createCoupon, deleteCoupon, toggleCoupon } from "@/app/admin/(panel)/coupons/actions";

/** Sends the form without React's automatic reset, so a rejected save keeps what was typed. */
const keep = (action: (fd: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  startTransition(() => action(fd));
};

const KINDS = [
  { value: "PERCENT", label: "% off", hint: "A percentage off the products" },
  { value: "FIXED", label: "EGP off", hint: "A fixed amount off the products" },
  { value: "FREE_SHIPPING", label: "Free delivery", hint: "The delivery fee is waived" },
] as const;

export default function CouponForm() {
  const [s, action, pending] = useActionState(createCoupon, null);
  const [kind, setKind] = useState<(typeof KINDS)[number]["value"]>("PERCENT");
  const form = useRef<HTMLFormElement>(null);

  // a saved code clears the form for the next one
  useEffect(() => {
    if (s?.ok) {
      form.current?.reset();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the kind with the form
      setKind("PERCENT");
    }
  }, [s]);

  return (
    <form ref={form} onSubmit={keep(action)} className="space-y-5">
      <div>
        <label className="label" htmlFor="c-code">Code</label>
        <input id="c-code" name="code" required maxLength={24} dir="ltr" autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="VYBE10" className="field text-start uppercase" />
        <p className="mt-1 text-xs text-muted">Letters, numbers, - or _. Customers can type it in small or capital letters.</p>
      </div>

      <fieldset>
        <legend className="label">The code gives</legend>
        <div className="grid grid-cols-3 gap-2">
          {KINDS.map((k) => (
            <label key={k.value} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-2 text-center text-sm ${kind === k.value ? "border-ink bg-ink text-white" : "border-line"}`}>
              <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="sr-only" />
              {k.label}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted">{KINDS.find((k) => k.value === kind)?.hint}.</p>
      </fieldset>

      {kind !== "FREE_SHIPPING" && (
        <div>
          <label className="label" htmlFor="c-value">{kind === "PERCENT" ? "Percent off (1–90)" : "EGP off"}</label>
          <input id="c-value" name="value" required inputMode="decimal" dir="ltr" className="field text-start" placeholder={kind === "PERCENT" ? "10" : "100"} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="c-min">Minimum order (EGP)</label>
          <input id="c-min" name="minSubtotal" inputMode="decimal" dir="ltr" defaultValue="0" className="field text-start" />
          <p className="mt-1 text-xs text-muted">0 = any order.</p>
        </div>
        <div>
          <label className="label" htmlFor="c-uses">Total uses</label>
          <input id="c-uses" name="maxUses" inputMode="numeric" dir="ltr" className="field text-start" placeholder="No limit" />
          <p className="mt-1 text-xs text-muted">Empty = no limit.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="c-start">Starts <span className="font-normal text-muted normal-case">(optional)</span></label>
          <input id="c-start" name="startsAt" type="datetime-local" dir="ltr" className="field text-start" />
        </div>
        <div>
          <label className="label" htmlFor="c-end">Ends <span className="font-normal text-muted normal-case">(optional)</span></label>
          <input id="c-end" name="endsAt" type="datetime-local" dir="ltr" className="field text-start" />
        </div>
      </div>
      <p className="-mt-2 text-xs text-muted">Cairo time. Empty = starts now and never ends.</p>

      <button disabled={pending} className="btn btn-solid w-full">{pending ? "Saving…" : "Create code"}</button>
      {s?.error && <p role="alert" className="rounded-xl bg-bad/10 p-3 text-sm text-bad">{s.error}</p>}
      {s?.ok && <p role="status" className="rounded-xl bg-ok/10 p-3 text-sm text-ok">{s.ok}</p>}
    </form>
  );
}

export function CouponRowActions({ id, code, active }: { id: string; code: string; active: boolean }) {
  const [busy, start] = useTransition();
  return (
    <div className="flex gap-2">
      <button type="button" disabled={busy} onClick={() => start(() => toggleCoupon(id))} className="min-h-11 rounded-full border border-line px-4 text-xs font-medium disabled:opacity-40">
        {active ? "Pause" : "Resume"}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (confirm(`Delete ${code}? Customers won't be able to use it. Orders that used it keep their discount.`)) start(() => deleteCoupon(id));
        }}
        className="min-h-11 rounded-full border border-bad/30 px-4 text-xs font-medium text-bad disabled:opacity-40"
      >
        Delete
      </button>
    </div>
  );
}
