"use client";

/* Meta Pixel + TikTok Pixel. The stubs queue calls immediately (no network); the
   real scripts load once the page is idle, then flush the queue. */

type Fbq = ((...args: unknown[]) => void) & { queue?: unknown[]; callMethod?: (...a: unknown[]) => void; loaded?: boolean; version?: string; push?: unknown };
type Ttq = unknown[] & { [k: string]: unknown };
declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
    ttq?: Ttq;
    TiktokAnalyticsObject?: string;
    __vyPixels?: { meta: boolean; tiktok: boolean };
  }
}

function idle(fn: () => void) {
  const run = () => ("requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1500));
  if (document.readyState === "complete") run();
  else window.addEventListener("load", run, { once: true });
}

function addScript(src: string) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

export function installPixels(meta: string[], tiktok: string[]) {
  if (typeof window === "undefined" || window.__vyPixels) return;
  window.__vyPixels = { meta: meta.length > 0, tiktok: tiktok.length > 0 };

  if (meta.length) {
    const n: Fbq = function (...args: unknown[]) {
      if (n.callMethod) n.callMethod(...args);
      else n.queue!.push(args);
    } as Fbq;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    window.fbq = n;
    window._fbq = n;
    for (const id of meta) n("init", id);
    idle(() => addScript("https://connect.facebook.net/en_US/fbevents.js"));
  }

  if (tiktok.length) {
    window.TiktokAnalyticsObject = "ttq";
    const ttq = (window.ttq = (window.ttq || []) as Ttq);
    const methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"];
    const setAndDefer = (t: Ttq, e: string) => {
      t[e] = (...args: unknown[]) => t.push([e, ...args]);
    };
    methods.forEach((m) => setAndDefer(ttq, m));
    ttq.instance = (id: string) => {
      const inst = ((ttq._i as Record<string, Ttq>)[id] || []) as Ttq;
      methods.forEach((m) => setAndDefer(inst, m));
      return inst;
    };
    ttq.load = (id: string) => {
      const url = "https://analytics.tiktok.com/i18n/pixel/events.js";
      ttq._i = (ttq._i as object) || {};
      (ttq._i as Record<string, unknown>)[id] = Object.assign([], { _u: url });
      ttq._t = (ttq._t as object) || {};
      (ttq._t as Record<string, number>)[id] = +new Date();
      ttq._o = (ttq._o as object) || {};
      (ttq._o as Record<string, object>)[id] = {};
      addScript(`${url}?sdkid=${encodeURIComponent(id)}&lib=ttq`);
    };
    idle(() => tiktok.forEach((id) => (ttq.load as (id: string) => void)(id)));
  }
}

const call = (obj: unknown, method: string, ...args: unknown[]) => {
  const fn = (obj as Record<string, unknown> | undefined)?.[method];
  if (typeof fn === "function") (fn as (...a: unknown[]) => void)(...args);
};

export function trackPageView() {
  window.fbq?.("track", "PageView");
  call(window.ttq, "page");
}

type Item = { id: string; name: string; price: number; quantity: number };
const money = (piasters: number) => Math.round(piasters) / 100;

export function trackAddToCart(item: Item) {
  const value = money(item.price * item.quantity);
  window.fbq?.("track", "AddToCart", { content_ids: [item.id], content_name: item.name, content_type: "product", value, currency: "EGP" });
  call(window.ttq, "track", "AddToCart", { contents: [{ content_id: item.id, content_name: item.name, quantity: item.quantity, price: money(item.price) }], content_type: "product", value, currency: "EGP" });
}

export function trackInitiateCheckout(items: Item[], total: number) {
  const value = money(total);
  window.fbq?.("track", "InitiateCheckout", { content_ids: items.map((i) => i.id), num_items: items.reduce((s, i) => s + i.quantity, 0), value, currency: "EGP" });
  call(window.ttq, "track", "InitiateCheckout", { contents: items.map((i) => ({ content_id: i.id, quantity: i.quantity, price: money(i.price) })), value, currency: "EGP" });
}

/* Fires once per order: the order number is the event id, and a local flag stops reload repeats. */
export function trackPurchase(orderNumber: string, items: Item[], total: number) {
  const key = `vy_purchase_${orderNumber}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {}
  const value = money(total);
  window.fbq?.("track", "Purchase", { content_ids: items.map((i) => i.id), content_type: "product", num_items: items.reduce((s, i) => s + i.quantity, 0), value, currency: "EGP" }, { eventID: orderNumber });
  call(window.ttq, "track", "CompletePayment", { contents: items.map((i) => ({ content_id: i.id, content_name: i.name, quantity: i.quantity, price: money(i.price) })), value, currency: "EGP" }, { event_id: orderNumber });
}
