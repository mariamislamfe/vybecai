"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { changeAdminPassword } from "@/app/admin/auth-actions";
import { saveContact, saveFaq, saveLaunch, savePixels, saveStoreSettings } from "@/app/admin/(panel)/settings/actions";
import type { ContactSettings, FaqItem } from "@/lib/settings";

/** Sends the form without React's automatic reset, so a rejected save keeps what was typed. */
const keep = (action: (fd: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
  startTransition(() => action(fd));
};

function Msg({ s }: { s: { error?: string; ok?: string } | null }) {
  if (s?.error) return <p role="alert" className="mt-3 rounded-xl bg-bad/10 p-3 text-sm text-bad">{s.error}</p>;
  if (s?.ok) return <p role="status" className="mt-3 rounded-xl bg-ok/10 p-3 text-sm text-ok">{s.ok}</p>;
  return null;
}

export function StoreSettingsForm({ shippingFee, freeShippingOver, notifyEmails }: { shippingFee: number; freeShippingOver: number; notifyEmails: string[] }) {
  const [s, action, pending] = useActionState(saveStoreSettings, null);
  return (
    <form onSubmit={keep(action)} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="s-ship">Delivery fee (EGP)</label>
          <input id="s-ship" name="shippingFee" inputMode="decimal" dir="ltr" defaultValue={shippingFee / 100} className="field text-start" />
        </div>
        <div>
          <label className="label" htmlFor="s-free">Free delivery over (EGP)</label>
          <input id="s-free" name="freeShippingOver" inputMode="decimal" dir="ltr" defaultValue={freeShippingOver / 100} className="field text-start" />
          <p className="mt-1 text-xs text-muted">0 = never free.</p>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="s-mail">Extra emails for new-order alerts</label>
        <textarea id="s-mail" name="notifyEmails" rows={2} dir="ltr" defaultValue={notifyEmails.join("\n")} className="field text-start" placeholder="one per line" />
        <p className="mt-1 text-xs text-muted">Owners and brand admins are notified in the dashboard automatically. Emails are sent only when the server has SMTP set up.</p>
      </div>
      <button disabled={pending} className="btn btn-solid">{pending ? "Saving…" : "Save store settings"}</button>
      <Msg s={s} />
    </form>
  );
}

export function ContactForm(c: ContactSettings) {
  const [s, action, pending] = useActionState(saveContact, null);
  const field = (id: keyof ContactSettings, label: string, hint: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label className="label" htmlFor={`ct-${id}`}>{label}</label>
      <input id={`ct-${id}`} name={id} dir="ltr" defaultValue={c[id] as string} className="field text-start" {...props} />
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  );
  return (
    <form onSubmit={keep(action)} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="ct-phones">Phone numbers</label>
          <textarea id="ct-phones" name="phones" rows={3} dir="ltr" defaultValue={c.phones.join("\n")} className="field text-start" placeholder={"0100 123 4567"} />
          <p className="mt-1 text-xs text-muted">One per line, up to 3. Customers can tap to call.</p>
        </div>
        {field("whatsapp", "WhatsApp", "The number customers message. Opens a WhatsApp chat.", { inputMode: "tel", placeholder: "+20 100 123 4567", maxLength: 20 })}
        {field("email", "Email", "Shown in the footer for customer questions.", { type: "email", placeholder: "hello@vybecai.com", maxLength: 120 })}
        {field("instagram", "Instagram", "A link or an @handle.", { placeholder: "@vybecai", maxLength: 200 })}
        {field("tiktok", "TikTok", "A link or an @handle.", { placeholder: "@vybecai", maxLength: 200 })}
        {field("facebook", "Facebook", "A link or the page name.", { placeholder: "facebook.com/vybecai", maxLength: 200 })}
      </div>
      <p className="text-xs text-muted">They show in the footer of every page. Leave a field empty to hide it.</p>
      <button disabled={pending} className="btn btn-solid">{pending ? "Saving…" : "Save contact details"}</button>
      <Msg s={s} />
    </form>
  );
}

export function PixelsForm({ meta, tiktok }: { meta: string[]; tiktok: string[] }) {
  const [s, action, pending] = useActionState(savePixels, null);
  return (
    <form onSubmit={keep(action)} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="px-meta">Meta Pixel IDs</label>
          <textarea id="px-meta" name="meta" rows={3} dir="ltr" inputMode="numeric" defaultValue={meta.join("\n")} className="field text-start font-mono text-sm" placeholder="123456789012345" />
          <p className="mt-1 text-xs text-muted">Digits only, one per line, up to 5.</p>
        </div>
        <div>
          <label className="label" htmlFor="px-tt">TikTok Pixel IDs</label>
          <textarea id="px-tt" name="tiktok" rows={3} dir="ltr" defaultValue={tiktok.join("\n")} className="field text-start font-mono text-sm" placeholder="C4ABC123DEF456GHI789" />
          <p className="mt-1 text-xs text-muted">Letters and digits, one per line, up to 5.</p>
        </div>
      </div>
      <p className="text-xs text-muted">Empty = no tracking. Events sent: page views, add to cart, checkout started, and purchase (Meta “Purchase” / TikTok “CompletePayment”, once per order).</p>
      <button disabled={pending} className="btn btn-solid">{pending ? "Saving…" : "Save tracking pixels"}</button>
      <Msg s={s} />
    </form>
  );
}

export function LaunchForm({ at, label, live }: { at: string; label: string; live: boolean }) {
  const [s, action, pending] = useActionState(saveLaunch, null);
  return (
    <form onSubmit={keep(action)} className="space-y-4">
      <div className="grid max-w-xl gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="l-label">Name</label>
          <input id="l-label" name="label" required maxLength={30} defaultValue={label} placeholder="Launch, Summer drop, Black Friday…" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="l-at">Ends at (Cairo time)</label>
          <input id="l-at" name="at" type="datetime-local" dir="ltr" defaultValue={at} className="field text-start" />
        </div>
      </div>
      <p className="text-xs text-muted">
        {live ? "The countdown is showing on the home page now." : at ? "This time has passed, so no countdown is showing." : "No date set, so no countdown is showing."} Use it for the launch or any occasion — change the name and the date and save. It hides itself when the time comes; the store stays open either way.
      </p>
      <div className="flex flex-wrap gap-3">
        <button disabled={pending} className="btn btn-solid">{pending ? "Saving…" : "Save countdown"}</button>
        {at && <button disabled={pending} name="clear" value="1" className="btn btn-ghost">Remove countdown</button>}
      </div>
      <Msg s={s} />
    </form>
  );
}

export function AdminPasswordForm() {
  const [s, action, pending] = useActionState(changeAdminPassword, null);
  return (
    <form action={action} className="max-w-md space-y-4">
      <div><label className="label" htmlFor="ap-c">Current password</label><input id="ap-c" name="current" type="password" autoComplete="current-password" required className="field" /></div>
      <div><label className="label" htmlFor="ap-n">New password</label><input id="ap-n" name="next" type="password" autoComplete="new-password" required minLength={8} maxLength={200} className="field" /><p className="mt-1 text-xs text-muted">At least 8 characters.</p></div>
      <div><label className="label" htmlFor="ap-r">Confirm new password</label><input id="ap-r" name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={200} className="field" /></div>
      <button disabled={pending} className="btn btn-solid">{pending ? "Saving…" : "Change password"}</button>
      <Msg s={s} />
    </form>
  );
}

/** The FAQ: question + answer rows you can add, remove and reorder. Empty rows are dropped on save. */
export function FaqForm({ items }: { items: FaqItem[] }) {
  const [s, action, pending] = useActionState(saveFaq, null);
  const next = useRef(items.length);
  const [rows, setRows] = useState(() => items.map((x, i) => ({ ...x, id: i })));
  const move = (i: number, d: number) =>
    setRows((r) => {
      const c = [...r];
      [c[i], c[i + d]] = [c[i + d], c[i]];
      return c;
    });
  return (
    <form onSubmit={keep(action)} className="space-y-4">
      <ol className="space-y-3">
        {rows.map((r, i) => (
          <li key={r.id} className="rounded-2xl border border-line p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted">Question {i + 1}</span>
              <span className="flex gap-1">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="btn btn-ghost min-h-9 px-3 text-xs" aria-label={`Move question ${i + 1} up`}>↑</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} className="btn btn-ghost min-h-9 px-3 text-xs" aria-label={`Move question ${i + 1} down`}>↓</button>
                <button type="button" onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))} className="btn btn-ghost min-h-9 px-3 text-xs text-bad" aria-label={`Remove question ${i + 1}`}>Remove</button>
              </span>
            </div>
            <label className="sr-only" htmlFor={`fq-q-${r.id}`}>Question {i + 1}</label>
            <input id={`fq-q-${r.id}`} name="q" defaultValue={r.q} maxLength={160} placeholder="The question" className="field font-semibold" />
            <label className="sr-only" htmlFor={`fq-a-${r.id}`}>Answer {i + 1}</label>
            <textarea id={`fq-a-${r.id}`} name="a" defaultValue={r.a} maxLength={1000} rows={3} placeholder="The answer" className="field mt-2" />
          </li>
        ))}
      </ol>
      {rows.length < 20 && (
        <button type="button" onClick={() => setRows((r) => [...r, { q: "", a: "", id: next.current++ }])} className="btn btn-ghost">
          + Add a question
        </button>
      )}
      <p className="text-xs text-muted">The first four show in the footer of every page; all of them are on the FAQ page. The delivery fee is added there for you, from the store settings above. Remove every question to hide the FAQ.</p>
      <button disabled={pending} className="btn btn-solid">{pending ? "Saving…" : "Save questions"}</button>
      <Msg s={s} />
    </form>
  );
}
