"use client";

import { useSyncExternalStore } from "react";

/*
 * The wishlist: product ids saved in the shopper's own browser, newest first.
 * No account needed. Every open tab and every heart on the page stays in step.
 */
const KEY = "vybe.wishlist";
const EVENT = "vybe-wishlist";
const MAX = 100;
const EMPTY: string[] = [];
let cacheRaw: string | null = null;
let cacheIds: string[] = EMPTY;

function read(): string[] {
  const raw = localStorage.getItem(KEY);
  if (raw === cacheRaw) return cacheIds;
  cacheRaw = raw;
  try {
    const v = JSON.parse(raw ?? "[]");
    cacheIds = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX) : EMPTY;
  } catch {
    cacheIds = EMPTY;
  }
  return cacheIds;
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function write(ids: string[]) {
  localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX)));
  window.dispatchEvent(new Event(EVENT));
}

export function toggleWish(id: string) {
  const ids = read();
  write(ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids]);
}

export function removeWish(id: string) {
  write(read().filter((x) => x !== id));
}

/** The saved ids; empty on the server and until the page has loaded. */
export function useWishlist(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
