"use client";

import { useTransition } from "react";
import { markNotificationsRead } from "@/app/admin/(panel)/orders/actions";

export default function MarkAllRead() {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(() => markNotificationsRead())} className="btn btn-ghost">
      {pending ? "…" : "Mark all as read"}
    </button>
  );
}
