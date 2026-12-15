"use client";

import { useState, useTransition } from "react";
import { setOrderStatus } from "@/app/admin/(panel)/orders/actions";
import { STATUS_LABEL } from "@/lib/format";

const NEXT: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

export default function OrderStatusControl({ orderId, status }: { orderId: string; status: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const options = NEXT[status] ?? [];

  if (!options.length) return <p className="text-sm text-muted">{status === "DELIVERED" ? "Delivered — this order is complete." : "Cancelled. Stock was returned."}</p>;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {options.map((s) => (
          <button
            key={s}
            disabled={pending}
            onClick={() => {
              if (s === "CANCELLED" && !confirm("Cancel this order? Its items go back into stock. This can't be undone.")) return;
              setError(null);
              start(async () => {
                const r = await setOrderStatus(orderId, s);
                if (r.error) setError(r.error);
              });
            }}
            className={`btn min-h-11 ${s === "CANCELLED" ? "border border-bad/40 text-bad hover:bg-bad/5" : "btn-solid"}`}
          >
            {pending ? "Saving…" : s === "CANCELLED" ? "Cancel order" : `Mark as ${STATUS_LABEL[s].toLowerCase()}`}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-bad">{error}</p>}
    </div>
  );
}
