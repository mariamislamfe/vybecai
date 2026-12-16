"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import CategoryArt, { lookFor } from "./CategoryArt";
import "./bags.css";

export type BagCategory = { slug: string; name: string; brands: { name: string }[] };

/**
 * Every category is a VYBECAI paper bag on the shelf. Hover one (or scroll it into view on a
 * phone) and what's inside rises out of it. Tap to shop that category.
 */
export default function BagShelf({ items }: { items: BagCategory[] }) {
  const root = useRef<HTMLUListElement>(null);

  // phones have no hover: open each bag while it's in view
  useEffect(() => {
    if (matchMedia("(hover: hover)").matches) return;
    const bags = [...root.current!.querySelectorAll<HTMLElement>(".bg-link")];
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.target.classList.toggle("is-open", e.isIntersecting)),
      { threshold: 0.7 },
    );
    bags.forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, []);

  if (!items.length) return null;

  return (
    <ul ref={root} className="bg-row" aria-label="Categories">
      {items.map((c, i) => {
        const look = lookFor(c.slug, i);
        return (
          <li key={c.slug} className="bg-cell" style={{ ["--d" as string]: `${i * 90}ms` }}>
            <Link
              href={`/c/${c.slug}`}
              className="bg-link"
              aria-label={`${c.name}: ${c.brands.map((b) => b.name).join(", ")}`}
              style={{ ["--bag" as string]: look.bg, ["--bag-soft" as string]: look.soft, ["--bag-text" as string]: look.text }}
            >
              <span className="bg-bag">
                <span className="bg-inside" aria-hidden="true" />
                <svg className="bg-handle" viewBox="0 0 100 44" aria-hidden="true">
                  <path d="M14 44C14 4 86 4 86 44" />
                </svg>
                <span className="bg-item"><CategoryArt slug={c.slug} name={c.name} /></span>
                <span className="bg-front" aria-hidden="true">
                  <span className="bg-mark">
                    VYBECAI
                    <svg viewBox="-10 -10 20 20"><path d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z" /></svg>
                  </span>
                  <span className="bg-name">{c.name}</span>
                  <span className="bg-brands">{c.brands.map((b) => b.name).join(" · ")}</span>
                </span>
              </span>
              <span className="bg-shadow" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
