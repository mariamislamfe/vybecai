"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { lookFor, type CategoryLook } from "./categoryLook";
import { ArrowIcon } from "./Icons";
import "./bags.css";

export type BagCategory = {
  slug: string;
  name: string;
  /** the bag colour picked in the dashboard, or null for the default */
  color: string | null;
  brands: { slug: string; name: string; logo: string | null }[];
};

const SHOWN = 3;

const bagVars = (look: CategoryLook, name: string) => ({
  ["--bag" as string]: look.bg,
  ["--bag-soft" as string]: look.soft,
  ["--bag-text" as string]: look.text,
  ["--chars" as string]: Math.max(6, name.length),
});

const Mark = () => (
  <span className="bg-mark" aria-hidden="true">
    VYBECAI
    <svg viewBox="-10 -10 20 20"><path d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z" /></svg>
  </span>
);

/**
 * Every category is a VYBECAI paper bag on the shelf, with its brands inside as tags.
 * Hovering a bag (computer) lifts a few tags out of it as a hint. Clicking or tapping a bag opens it:
 * the bag moves to the middle of the screen and every brand in it flies out of its opening as a card,
 * each one whole and readable however many there are. Closing puts them back in and the bag back on the shelf.
 */
export default function BagShelf({ items }: { items: BagCategory[] }) {
  const [open, setOpen] = useState<{ i: number; from: DOMRect } | null>(null);
  const units = useRef<(HTMLLIElement | null)[]>([]);

  const close = useCallback(() => setOpen(null), []);

  if (!items.length) return null;

  return (
    <div className="bg-wrap">
      <ul className="bg-row" aria-label="Categories" style={{ ["--n" as string]: items.length }}>
        {items.map((c, i) => {
          const look = lookFor(c.slug, i, c.color);
          const tags = c.brands.slice(0, SHOWN);
          const k = tags.length;
          const n = c.brands.length;
          return (
            <li
              key={c.slug}
              ref={(el) => {
                units.current[i] = el;
              }}
              className={`bg-unit${open?.i === i ? " is-away" : ""}`}
              style={bagVars(look, c.name)}
            >
              <div className="bg-bag">
                <span className="bg-inside" aria-hidden="true" />
                <svg className="bg-handle" viewBox="0 0 100 44" aria-hidden="true">
                  <path d="M14 44C14 4 86 4 86 44" />
                </svg>
                <ul className="bg-tags" aria-hidden="true">
                  {tags.map((b, j) => {
                    const off = j - (k - 1) / 2;
                    return (
                      <li key={b.slug} className="contents">
                        <span className="bg-tag" style={{ ["--c" as string]: off, ["--ac" as string]: Math.abs(off), ["--i" as string]: j }}>
                          {b.logo ? (
                            <span className="bg-logo">
                              <Image src={b.logo} alt="" fill sizes="120px" className="object-contain" />
                            </span>
                          ) : (
                            <span className="bg-tag-name">{b.name}</span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <Link
                  href={`/c/${c.slug}`}
                  className="bg-front"
                  aria-label={`${c.name}: ${n} brand${n === 1 ? "" : "s"}. Open the bag`}
                  aria-haspopup="dialog"
                  onClick={(e) => {
                    // a plain click opens the bag here; ctrl/cmd-click still opens the category in a new tab
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    const bag = units.current[i]?.querySelector(".bg-bag");
                    if (bag) setOpen({ i, from: bag.getBoundingClientRect() });
                  }}
                >
                  <Mark />
                  <span className="bg-kicker" aria-hidden="true">Category {String(i + 1).padStart(2, "0")}</span>
                  <span className="bg-name" aria-hidden="true">{c.name}</span>
                  <span className="bg-count" aria-hidden="true">
                    {n} brand{n === 1 ? "" : "s"}<span className="bg-count-word">&nbsp;inside</span> <ArrowIcon className="size-3" />
                  </span>
                </Link>
              </div>
              <span className="bg-shadow" aria-hidden="true" />
            </li>
          );
        })}
      </ul>
      {open && (
        <BagStage
          key={items[open.i].slug}
          cat={items[open.i]}
          index={open.i}
          from={open.from}
          onClosed={close}
          returnTo={() => units.current[open.i]?.querySelector<HTMLElement>(".bg-front")}
        />
      )}
    </div>
  );
}

/** The opened bag: centred at the bottom of the screen, its brands out of it and arranged above it. */
function BagStage({
  cat,
  index,
  from,
  onClosed,
  returnTo,
}: {
  cat: BagCategory;
  index: number;
  from: DOMRect;
  onClosed: () => void;
  returnTo: () => HTMLElement | null | undefined;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<"from" | "in" | "out">("from");
  const look = lookFor(cat.slug, index, cat.color);
  const n = cat.brands.length;

  // where every piece starts: the bag where it sat on the shelf, each card squeezed into the bag's opening
  useLayoutEffect(() => {
    const root = stage.current;
    if (!root) return;
    const bag = root.querySelector<HTMLElement>(".bg-stage-bag .bg-bag");
    const mouth = root.querySelector<HTMLElement>(".bg-stage-bag .bg-inside");
    if (!bag || !mouth) return;
    // measure everything where it ends up first: the cards come out of the bag's opening once it has landed
    const to = bag.getBoundingClientRect();
    const m = mouth.getBoundingClientRect();
    const mx = m.left + m.width / 2;
    const my = m.top + m.height / 2;
    const cards = [...root.querySelectorAll<HTMLElement>(".bg-card")].map((card) => [card, card.getBoundingClientRect()] as const);
    bag.style.setProperty("--fx", `${from.left - to.left}px`);
    bag.style.setProperty("--fy", `${from.top - to.top}px`);
    bag.style.setProperty("--fs", `${from.width / to.width}`);
    for (const [card, r] of cards) {
      card.style.setProperty("--fx", `${mx - (r.left + r.width / 2)}px`);
      card.style.setProperty("--fy", `${my - (r.top + r.height / 2)}px`);
    }
    // apply the start positions now (with no transition), then let everything move in the next frame
    void root.offsetWidth;
    // (a timer as well as a frame, so it never waits on a tab the browser isn't drawing)
    const go = () => setPhase((p) => (p === "from" ? "in" : p));
    const f = requestAnimationFrame(go);
    const t = setTimeout(go, 50);
    return () => {
      cancelAnimationFrame(f);
      clearTimeout(t);
    };
  }, [from]);

  const shut = useCallback(() => setPhase((p) => (p === "out" ? p : "out")), []);

  // after the brands are back in the bag and the bag is back on the shelf, unmount
  useEffect(() => {
    if (phase !== "out") return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => {
      onClosed();
      returnTo()?.focus({ preventScroll: true });
    }, reduced ? 0 : 760);
    return () => clearTimeout(t);
  }, [phase, onClosed, returnTo]);

  // Esc closes, the page underneath doesn't scroll, focus moves into the dialog
  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    closeBtn.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") shut();
    };
    document.addEventListener("keydown", esc);
    return () => {
      html.style.overflow = before;
      document.removeEventListener("keydown", esc);
    };
  }, [shut]);

  return createPortal(
    <div
      ref={stage}
      className={`bg-stage is-${phase}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${cat.name}: ${n} brand${n === 1 ? "" : "s"}`}
      style={bagVars(look, cat.name)}
    >
      <button type="button" className="bg-stage-scrim" aria-hidden="true" tabIndex={-1} onClick={shut} />
      <div className="bg-stage-head">
        <p className="bg-stage-title">
          <span className="bg-stage-kicker">Category {String(index + 1).padStart(2, "0")}</span>
          <span className="bg-stage-name">{cat.name}</span>
          <span className="bg-stage-n">
            {n} brand{n === 1 ? "" : "s"} inside
          </span>
        </p>
        <button ref={closeBtn} type="button" className="bg-stage-close" onClick={shut} aria-label={`Close ${cat.name}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      <div className="bg-stage-cards">
        <ul className="bg-stage-grid" aria-label={`Brands in ${cat.name}`} style={{ ["--n" as string]: n }}>
          {cat.brands.map((b, j) => (
            <li key={b.slug} className="bg-card" style={{ ["--i" as string]: j, ["--r" as string]: `${((j * 7) % 5) * 6 - 12}deg` }}>
              <Link href={`/b/${b.slug}?c=${cat.slug}`} className="bg-card-link">
                <span className="bg-card-logo">
                  {b.logo ? (
                    <Image src={b.logo} alt="" fill sizes="160px" className="object-contain" />
                  ) : (
                    <span className="bg-card-initial" aria-hidden="true">{b.name.charAt(0)}</span>
                  )}
                </span>
                <span className="bg-card-name">{b.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-stage-foot">
        <div className="bg-unit bg-stage-bag" aria-hidden="true">
          <div className="bg-bag">
            <span className="bg-inside" />
            <svg className="bg-handle" viewBox="0 0 100 44">
              <path d="M14 44C14 4 86 4 86 44" />
            </svg>
            <div className="bg-front">
              <Mark />
              <span className="bg-kicker">Category {String(index + 1).padStart(2, "0")}</span>
              <span className="bg-name">{cat.name}</span>
              <span className="bg-count">
                {n} brand{n === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </div>
        <Link href={`/c/${cat.slug}`} className="bg-stage-all">
          Shop all {cat.name.toLowerCase()} <ArrowIcon className="size-4" />
        </Link>
      </div>
    </div>,
    document.body,
  );
}
