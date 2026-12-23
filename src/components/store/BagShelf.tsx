"use client";

import { useEffect, useRef, useState } from "react";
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

/** Where tag j of k sits once it is out of the bag: its column from the centre, and its row up from the bag. */
function spot(j: number, k: number, cols: number) {
  const row = Math.floor(j / cols);
  const rows = Math.ceil(k / cols);
  const inRow = row === rows - 1 ? k - row * cols : cols;
  return { x: (j % cols) - (inRow - 1) / 2, y: rows - 1 - row };
}
/** Tags per row, on a computer and on a phone. */
const wideCols = (k: number) => (k <= 3 ? k : k === 4 ? 2 : k <= 6 ? 3 : 4);
const phoneCols = (k: number) => Math.min(k, 2);

/**
 * Every category is a VYBECAI paper bag on the shelf, with its brands inside as tags.
 * On a computer, hovering a bag lifts every brand out of it, side by side and in rows, never on top of each other. On a phone it takes two taps:
 * the first lifts the brands out, the second opens the category. A tag opens that brand in this category.
 */
export default function BagShelf({ items }: { items: BagCategory[] }) {
  const root = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<string | null>(null);

  // a tap anywhere outside the shelf puts the brands back in their bag
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  // brands of a bag near the edge of the screen shift sideways just enough to stay on it
  useEffect(() => {
    const ul = root.current;
    if (!ul) return;
    const place = () => {
      const screen = document.documentElement.clientWidth;
      const wide = matchMedia("(min-width: 768px)").matches;
      ul.querySelectorAll<HTMLElement>(":scope > .bg-unit").forEach((unit) => {
        const tags = unit.querySelectorAll<HTMLElement>(".bg-tag");
        if (!tags.length) return;
        const cols = (wide ? wideCols : phoneCols)(tags.length);
        const half = (cols * tags[0].offsetWidth + (cols - 1) * 8) / 2 + 10;
        const r = unit.getBoundingClientRect();
        const mid = r.left + r.width / 2;
        const shift = Math.max(half - mid, 0) + Math.min(screen - half - mid, 0);
        unit.style.setProperty("--shift", `${Math.round(shift)}px`);
      });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(ul);
    return () => ro.disconnect();
  }, [items]);

  if (!items.length) return null;

  return (
    <div className="bg-wrap">
      <ul ref={root} className="bg-row" aria-label="Categories" style={{ ["--n" as string]: items.length }}>
        {items.map((c, i) => {
          const look = lookFor(c.slug, i, c.color);
          const n = c.brands.length;
          const isOpen = open === c.slug;
          return (
            <li
              key={c.slug}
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
                  {c.brands.map((b, j) => {
                    const wide = spot(j, n, wideCols(n));
                    const phone = spot(j, n, phoneCols(n));
                    return (
                      <li key={b.slug} className="contents">
                        <Link
                          href={`/b/${b.slug}?c=${c.slug}`}
                          className="bg-tag"
                          style={{
                            ["--c" as string]: n === 1 ? 0 : (j % 3) - 1,
                            ["--i" as string]: Math.min(j, 8),
                            ["--wx" as string]: wide.x,
                            ["--wy" as string]: wide.y,
                            ["--px" as string]: phone.x,
                            ["--py" as string]: phone.y,
                          }}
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
                  onClick={(e) => {
                    // touch screens: the first tap shows the brands, the second opens the category
                    if (!isOpen && !matchMedia("(hover: hover)").matches) {
                      e.preventDefault();
                      setOpen(c.slug);
                      // many brands stand taller than the space above the bag: scroll up just enough to clear the header
                      const bag = e.currentTarget.closest<HTMLElement>(".bg-bag");
                      const tag = bag?.querySelector<HTMLElement>(".bg-tag");
                      if (!bag || !tag) return;
                      const cols = (matchMedia("(min-width: 768px)").matches ? wideCols : phoneCols)(n);
                      const top = bag.getBoundingClientRect().top + bag.offsetWidth * 0.5 - Math.ceil(n / cols) * (tag.offsetHeight + 8);
                      if (top < 84) window.scrollBy({ top: top - 84, behavior: "smooth" });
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
                      <><span className="bg-count-word">Tap again to&nbsp;</span>Open <ArrowIcon className="size-3" /></>
                    ) : (
                      <>{n} brand{n === 1 ? "" : "s"}<span className="bg-count-word">&nbsp;inside</span> <ArrowIcon className="size-3" /></>
                    )}
                  </span>
                </Link>
              </div>
              <span className="bg-shadow" aria-hidden="true" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
