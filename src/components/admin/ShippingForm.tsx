"use client";

import { useActionState } from "react";
import { saveShipping } from "@/app/admin/(panel)/orders/actions";

export default function ShippingForm({ orderId, courier, tracking }: { orderId: string; courier: string | null; tracking: string | null }) {
  const [s, action, pending] = useActionState(saveShipping, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <label className="label" htmlFor="sh-c">Courier</label>
        <input id="sh-c" name="courier" maxLength={60} defaultValue={courier ?? ""} className="field" placeholder="e.g. Bosta, Aramex" />
      </div>
      <div>
        <label className="label" htmlFor="sh-t">Tracking number</label>
        <input id="sh-t" name="tracking" maxLength={60} dir="ltr" defaultValue={tracking ?? ""} className="field text-start" />
      </div>
      <button disabled={pending} className="btn btn-ghost w-full">{pending ? "Saving…" : "Save delivery details"}</button>
      {s?.error && <p role="alert" className="text-sm text-bad">{s.error}</p>}
      {s?.ok && <p role="status" className="text-sm text-ok">{s.ok}</p>}
    </form>
  );
}
