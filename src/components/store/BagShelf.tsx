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

const SHOWN = 3;

/**
 * Every category is a VYBECAI paper bag on the shelf, with its brands inside as tags.
 * On a computer, hovering a bag lifts the brands out of it. On a phone it takes two taps:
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
                  onClick={(e) => {
                    // touch screens: the first tap shows the brands, the second opens the category
                    if (!isOpen && !matchMedia("(hover: hover)").matches) {
                      e.preventDefault();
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
