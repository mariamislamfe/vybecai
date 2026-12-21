"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { lookFor } from "./categoryLook";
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

/**
 * Every category is a VYBECAI paper bag on the shelf, with its brands inside as tags.
 * On a computer, hovering a bag lifts a few brand tags out of it as a hint. A click (or tap) opens a tray
 * under that row of bags with every brand in it, each one whole and readable however many there are;
 * clicking the bag again (or "Open") opens the category.
 */
export default function BagShelf({ items }: { items: BagCategory[] }) {
  const root = useRef<HTMLUListElement>(null);
  const tray = useRef<HTMLLIElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  // the tray sits after the last bag on the opened bag's row; its notch points at that bag
  const [place, setPlace] = useState<{ after: number; notch: number; width: number }>({ after: 0, notch: 0, width: 0 });

  const measure = useCallback((slug: string) => {
    const row = root.current;
    if (!row) return;
    const units = [...row.querySelectorAll<HTMLElement>(":scope > .bg-unit")];
    const i = units.findIndex((u) => u.dataset.slug === slug);
    if (i < 0) return;
    const top = units[i].offsetTop;
    let after = i;
    while (after + 1 < units.length && units[after + 1].offsetTop === top) after++;
    const r = units[i].getBoundingClientRect();
    const box = row.getBoundingClientRect();
    setPlace({ after, notch: r.left + r.width / 2 - box.left, width: box.width });
  }, []);

  // a tap anywhere outside the shelf closes the tray; a turned phone re-measures the rows
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(null);
    };
    const resize = () => measure(open);
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("resize", resize);
    };
  }, [open, measure]);

  // bring the whole tray into view (a long brand list can run below the screen)
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => tray.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 120);
    return () => clearTimeout(t);
  }, [open]);

  const openCat = items.find((c) => c.slug === open) ?? null;
  const openLook = openCat ? lookFor(openCat.slug, items.indexOf(openCat), openCat.color) : null;

  if (!items.length) return null;

  return (
    <div className="bg-wrap">
      <ul ref={root} className="bg-row" aria-label="Categories" style={{ ["--n" as string]: items.length }}>
        {items.map((c, i) => {
          const look = lookFor(c.slug, i, c.color);
          const tags = c.brands.slice(0, SHOWN);
          const k = tags.length;
          const n = c.brands.length;
          const isOpen = open === c.slug;
          return (
            <Fragment key={c.slug}>
            <li
              data-slug={c.slug}
              className={`bg-unit${isOpen ? " is-open" : ""}`}
              style={{
                ["--bag" as string]: look.bg,
                ["--bag-soft" as string]: look.soft,
                ["--bag-text" as string]: look.text,
                ["--chars" as string]: Math.max(6, c.name.length),
              }}
            >
              <div className="bg-bag">
                <span className="bg-inside" aria-hidden="true" />
                <svg className="bg-handle" viewBox="0 0 100 44" aria-hidden="true">
                  <path d="M14 44C14 4 86 4 86 44" />
                </svg>
                <ul className="bg-tags" aria-label={`Brands in ${c.name}`}>
                  {tags.map((b, j) => {
                    const off = j - (k - 1) / 2;
                    return (
                      <li key={b.slug} className="contents">
                        <Link
                          href={`/b/${b.slug}?c=${c.slug}`}
                          className="bg-tag"
                          style={{ ["--c" as string]: off, ["--ac" as string]: Math.abs(off), ["--i" as string]: j }}
                          aria-label={`${b.name} in ${c.name}`}
                        >
                          {b.logo ? (
                            <span className="bg-logo">
                              <Image src={b.logo} alt="" fill sizes="120px" className="object-contain" />
                            </span>
                          ) : (
                            <span className="bg-tag-name">{b.name}</span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <Link
                  href={`/c/${c.slug}`}
                  className="bg-front"
                  aria-label={`${c.name}: ${n} brand${n === 1 ? "" : "s"}`}
                  aria-expanded={isOpen || undefined}
                  onClick={(e) => {
                    // the first click or tap shows the brands, the second opens the category
                    if (!isOpen) {
                      e.preventDefault();
                      measure(c.slug);
                      setOpen(c.slug);
                    }
                  }}
                >
                  <span className="bg-mark" aria-hidden="true">
                    VYBECAI
                    <svg viewBox="-10 -10 20 20"><path d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z" /></svg>
                  </span>
                  <span className="bg-kicker" aria-hidden="true">Category {String(i + 1).padStart(2, "0")}</span>
                  <span className="bg-name" aria-hidden="true">{c.name}</span>
                  <span className="bg-count" aria-hidden="true">
                    {isOpen ? (
                      <><span className="bg-count-word bg-touch">Tap again to&nbsp;</span><span className="bg-count-word bg-mouse">Click again to&nbsp;</span>Open <ArrowIcon className="size-3" /></>
                    ) : (
                      <>{n} brand{n === 1 ? "" : "s"}<span className="bg-count-word">&nbsp;inside</span> <ArrowIcon className="size-3" /></>
                    )}
                  </span>
                </Link>
              </div>
              <span className="bg-shadow" aria-hidden="true" />
            </li>
            {openCat && openLook && place.after === i && (
              <li
                ref={tray}
                key={`tray-${openCat.slug}`}
                className="bg-tray"
                style={{ ["--notch" as string]: `${place.notch}px`, ["--row" as string]: `${place.width}px`, ["--bag" as string]: openLook.bg }}
              >
                <div className="bg-tray-card">
                  <div className="bg-tray-head">
                    <p className="bg-tray-title">
                      <span>{openCat.name}</span>
                      <span className="bg-tray-n">
                        {openCat.brands.length} brand{openCat.brands.length === 1 ? "" : "s"} inside
                      </span>
                    </p>
                    <button type="button" className="bg-tray-close" onClick={() => setOpen(null)} aria-label={`Close ${openCat.name}`}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                    </button>
                  </div>
                  <ul className="bg-tray-grid" aria-label={`Brands in ${openCat.name}`}>
                    {openCat.brands.map((b, j) => (
                      <li key={b.slug} style={{ ["--i" as string]: j }}>
                        <Link href={`/b/${b.slug}?c=${openCat.slug}`} className="bg-tray-brand">
                          <span className="bg-tray-logo">
                            {b.logo ? (
                              <Image src={b.logo} alt="" fill sizes="140px" className="object-contain" />
                            ) : (
                              <span className="bg-tray-initial" aria-hidden="true">{b.name.charAt(0)}</span>
                            )}
                          </span>
                          <span className="bg-tray-name">{b.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link href={`/c/${openCat.slug}`} className="bg-tray-all">
                    Open {openCat.name} <ArrowIcon className="size-4" />
                  </Link>
                </div>
              </li>
            )}
            </Fragment>
          );
        })}
      </ul>
    </div>
  );
}
