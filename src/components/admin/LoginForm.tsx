"use client";

import { useActionState } from "react";
import { adminLogin } from "@/app/admin/auth-actions";

export default function LoginForm() {
  const [s, action, pending] = useActionState(adminLogin, null);
  return (
    <form action={action} className="mt-8 space-y-5">
      <div>
        <label className="label" htmlFor="a-email">Email</label>
        <input id="a-email" name="email" type="email" dir="ltr" autoComplete="username" required className="field text-start" />
      </div>
      <div>
        <label className="label" htmlFor="a-pass">Password</label>
        <input id="a-pass" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      <button disabled={pending} className="btn btn-solid w-full">{pending ? "Signing in…" : "Sign in"}</button>
      {s?.error && <p role="alert" className="rounded-xl bg-bad/10 p-3 text-sm text-bad">{s.error}</p>}
    </form>
  );
}
