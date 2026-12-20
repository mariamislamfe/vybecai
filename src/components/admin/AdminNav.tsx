"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { adminLogout } from "@/app/admin/auth-actions";
import Logo from "@/components/store/Logo";
import { CloseIcon, MenuIcon } from "@/components/store/Icons";

const OWNER = [
  ["/admin", "Overview"],
  ["/admin/orders", "Orders"],
  ["/admin/products", "Products"],
  ["/admin/brands", "Brands"],
  ["/admin/categories", "Categories"],
  ["/admin/customers", "Customers"],
  ["/admin/coupons", "Discount codes"],
  ["/admin/notifications", "Notifications"],
  ["/admin/settings", "Settings"],
] as const;
const BRAND = [
  ["/admin", "Orders for my brand"],
  ["/admin/notifications", "Notifications"],
  ["/admin/settings", "Password"],
] as const;

/* A short two-note chime, made in the browser (no sound file to download). */
function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [880, 1318.5].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      const t = ctx.currentTime + i * 0.16;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + 0.55);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch {}
}

export default function AdminNav({ role, name, brandName, unread: initial }: { role: "OWNER" | "BRAND_ADMIN"; name: string; brandName: string | null; unread: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initial);
  const items = role === "OWNER" ? OWNER : BRAND;

  // eslint-disable-next-line react-hooks/set-state-in-effect -- server value wins after navigation
  useEffect(() => setUnread(initial), [initial]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- close the mobile menu on navigation
  useEffect(() => setOpen(false), [pathname]);

  // new orders: ask every 20 s (browsers slow this down in background tabs, which is fine).
  // A new one pops up here, chimes, and shows a system notification if alerts are on.
  const [toast, setToast] = useState<{ id: string; title: string; body: string; orderId: string | null } | null>(null);
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("unsupported");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the browser's permission once
    setPerm(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  }, []);
  useEffect(() => {
    let last = initial;
    let seen = new Set<string>();
    let first = true;
    const tick = async () => {
      try {
        const r = await fetch("/api/admin/notifications", { cache: "no-store" });
        if (!r.ok) return;
        const { unread: n, latest } = (await r.json()) as { unread: number; latest: { id: string; title: string; body: string; orderId: string | null }[] };
        setUnread(n);
        const fresh = first ? [] : latest.filter((x) => !seen.has(x.id));
        seen = new Set(latest.map((x) => x.id));
        first = false;
        if (n > last && fresh.length) {
          const top = fresh[0];
          document.title = `(${n}) New order · VYBECAI`;
          setToast(top);
          chime();
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            const note = new Notification(top.title, { body: top.body, tag: top.id, icon: "/icon.svg" });
            note.onclick = () => { window.focus(); router.push(role === "OWNER" && top.orderId ? `/admin/orders/${top.orderId}` : "/admin"); };
          }
          router.refresh();
        }
        last = n;
      } catch {}
    };
    tick();
    const t = setInterval(tick, 20000);
    const onVis = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [initial, router, role]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 12000);
    return () => clearTimeout(t);
  }, [toast]);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <>
      <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
        <button className="grid size-11 place-items-center" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
        <Logo size={22} />
        <Link href="/admin/notifications" className="relative grid size-11 place-items-center" aria-label={`${unread} unread notifications`}>
          <Bell />
          {unread > 0 && <span className="absolute end-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-pink px-1 text-[10px] leading-[18px] font-bold">{unread}</span>}
        </Link>
      </div>

      <aside className={`${open ? "block" : "hidden"} fixed inset-x-0 top-16 bottom-0 z-30 overflow-y-auto border-e border-line bg-white lg:sticky lg:top-0 lg:block lg:h-dvh`}>
        <div className="hidden px-6 pt-7 lg:block">
          <Logo size={24} />
          <p className="eyebrow mt-2 text-[10px] text-muted">{role === "OWNER" ? "Owner dashboard" : `${brandName ?? "Brand"} · brand admin`}</p>
        </div>
        <nav aria-label="Dashboard" className="px-3 pt-6">
          <ul className="space-y-0.5">
            {items.map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActive(href) ? "page" : undefined}
                  className={`flex min-h-11 items-center justify-between rounded-xl px-3 text-sm transition-colors ${isActive(href) ? "bg-ink text-white" : "text-ink/75 hover:bg-paper hover:text-ink"}`}
                >
                  {label}
                  {href === "/admin/notifications" && unread > 0 && (
                    <span className="rounded-full bg-pink px-2 text-[11px] leading-5 font-bold text-ink">{unread}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-8 border-t border-line px-6 py-5 text-sm">
          <p className="truncate font-medium">{name}</p>
          <div className="mt-2 flex items-center gap-4">
            <Link href="/" target="_blank" className="text-xs text-muted underline-offset-4 hover:underline">View store ↗</Link>
            <form action={adminLogout}><button className="min-h-11 text-xs text-muted underline-offset-4 hover:text-bad hover:underline">Sign out</button></form>
          </div>
        </div>
      </aside>
      {perm === "default" && (
        <button
          type="button"
          onClick={async () => setPerm(await Notification.requestPermission())}
          className="fixed end-4 bottom-4 z-40 flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-white shadow-lg"
        >
          🔔 Turn on new-order alerts
        </button>
      )}
      <div aria-live="assertive" className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-end sm:inset-x-auto sm:end-6">
        {toast && (
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl border border-line bg-white p-4 shadow-[0_20px_50px_-20px_rgb(36_34_15/.5)] animate-[peek-in_.4s_var(--ease-out-expo)]">
            <div className="flex items-start gap-3">
              <span className="mt-1 size-2.5 shrink-0 rounded-full bg-pink-deep" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{toast.title}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{toast.body}</p>
                <Link href={role === "OWNER" && toast.orderId ? `/admin/orders/${toast.orderId}` : "/admin"} onClick={() => setToast(null)} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
                  Open order
                </Link>
              </div>
              <button type="button" onClick={() => setToast(null)} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-paper" aria-label="Dismiss">
                <CloseIcon />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function Bell() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth={1.6} aria-hidden="true">
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" strokeLinejoin="round" />
      <path d="M10 20a2 2 0 0 0 4 0" strokeLinecap="round" />
    </svg>
  );
}
