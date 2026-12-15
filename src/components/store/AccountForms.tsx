"use client";

import { useActionState, useState } from "react";
import { changeCustomerPassword, register, saveProfile, signIn, type FormState } from "@/app/(store)/account/actions";

function Msg({ s }: { s: FormState }) {
  if (!s) return null;
  if (s.error) return <p role="alert" className="mt-4 rounded-xl bg-bad/10 p-3 text-sm text-bad">{s.error}</p>;
  if (s.ok) return <p role="status" className="mt-4 rounded-xl bg-ok/10 p-3 text-sm text-ok">{s.ok}</p>;
  return null;
}

export function AuthForms({ next }: { next: string }) {
  const [tab, setTab] = useState<"in" | "up">("in");
  const [inState, inAction, inPending] = useActionState(signIn, null);
  const [upState, upAction, upPending] = useActionState(register, null);

  return (
    <div className="max-w-md">
      <div role="tablist" className="mb-8 inline-flex rounded-full border border-line p-1">
        {(["in", "up"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-11 rounded-full px-6 text-sm font-medium ${tab === t ? "bg-ink text-white" : "text-muted"}`}>
            {t === "in" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      {tab === "in" ? (
        <form action={inAction} className="space-y-5">
          <input type="hidden" name="next" value={next} />
          <div>
            <label className="label" htmlFor="in-email">Email</label>
            <input id="in-email" name="email" type="email" dir="ltr" autoComplete="email" required maxLength={120} defaultValue={inState?.fields?.email} className="field text-start" />
          </div>
          <div>
            <label className="label" htmlFor="in-pass">Password</label>
            <input id="in-pass" name="password" type="password" autoComplete="current-password" required maxLength={200} className="field" />
          </div>
          <button disabled={inPending} className="btn btn-solid w-full">{inPending ? "Signing in…" : "Sign in"}</button>
          <Msg s={inState} />
        </form>
      ) : (
        <form action={upAction} className="space-y-5">
          <input type="hidden" name="next" value={next} />
          <div>
            <label className="label" htmlFor="up-name">Name</label>
            <input id="up-name" name="name" autoComplete="name" required maxLength={80} defaultValue={upState?.fields?.name} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="up-email">Email</label>
            <input id="up-email" name="email" type="email" dir="ltr" autoComplete="email" required maxLength={120} defaultValue={upState?.fields?.email} className="field text-start" />
          </div>
          <div>
            <label className="label" htmlFor="up-pass">Password</label>
            <input id="up-pass" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} className="field" />
            <p className="mt-1.5 text-xs text-muted">At least 8 characters.</p>
          </div>
          <button disabled={upPending} className="btn btn-solid w-full">{upPending ? "Creating…" : "Create account"}</button>
          <Msg s={upState} />
        </form>
      )}
    </div>
  );
}

type Profile = { name: string; phone: string; governorate: string; city: string; address: string };

export function ProfileForm({ p, governorates }: { p: Profile; governorates: string[] }) {
  const [s, action, pending] = useActionState(saveProfile, null);
  return (
    <form action={action} className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="p-name">Name</label><input id="p-name" name="name" required maxLength={80} defaultValue={p.name} className="field" /></div>
        <div><label className="label" htmlFor="p-phone">Mobile</label><input id="p-phone" name="phone" type="tel" dir="ltr" maxLength={16} defaultValue={p.phone} className="field text-start" /></div>
        <div>
          <label className="label" htmlFor="p-gov">Governorate</label>
          <select id="p-gov" name="governorate" defaultValue={p.governorate} className="field">
            <option value="">—</option>
            {governorates.map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div><label className="label" htmlFor="p-city">City / area</label><input id="p-city" name="city" maxLength={60} defaultValue={p.city} className="field" /></div>
      </div>
      <div><label className="label" htmlFor="p-addr">Address</label><textarea id="p-addr" name="address" rows={2} maxLength={300} defaultValue={p.address} className="field" /></div>
      <button disabled={pending} className="btn btn-solid">{pending ? "Saving…" : "Save details"}</button>
      <Msg s={s} />
    </form>
  );
}

export function PasswordForm() {
  const [s, action, pending] = useActionState(changeCustomerPassword, null);
  return (
    <form action={action} className="max-w-md space-y-5">
      <div><label className="label" htmlFor="pw-c">Current password</label><input id="pw-c" name="current" type="password" autoComplete="current-password" required className="field" /></div>
      <div><label className="label" htmlFor="pw-n">New password</label><input id="pw-n" name="next" type="password" autoComplete="new-password" required minLength={8} maxLength={200} className="field" /></div>
      <div><label className="label" htmlFor="pw-r">Confirm new password</label><input id="pw-r" name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={200} className="field" /></div>
      <button disabled={pending} className="btn btn-ghost">{pending ? "Saving…" : "Change password"}</button>
      <Msg s={s} />
    </form>
  );
}
