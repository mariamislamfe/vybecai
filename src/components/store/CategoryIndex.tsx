"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowIcon } from "./Icons";
import "./category-index.css";

export type IndexItem = { slug: string; name: string; tagline: string | null; image: string | null; brands: { name: string; logo: string | null }[] };

/*
 * The categories as a large editorial index. On a computer, the hovered category's photo
 * follows the pointer (drawn only while it moves) and the name fills with pink.
 * On a phone each row carries its own photo and brands.
 */
export default function CategoryIndex({ items }: { items: IndexItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  const float = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = root.current!, card = float.current!;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, first = true;
    const frame = () => {
      raf = 0;
      x += (tx - x) * (still ? 1 : 0.16);
      y += (ty - y) * (still ? 1 : 0.16);
      const tilt = still ? 0 : Math.max(-8, Math.min(8, (tx - x) * 0.06));
      card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
      if (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = e.clientX - r.left - card.offsetWidth / 2;
      ty = e.clientY - r.top - card.offsetHeight * 0.55;
      if (first) { x = tx; y = ty; first = false; }
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onLeave = () => { first = true; };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={root} className="cat-index" onPointerLeave={() => setHover(null)}>
      <ol>
        {items.map((c, i) => (
          <li key={c.slug}>
            <Link
              href={`/c/${c.slug}`}
              className={`cat-row group ${hover !== null && hover !== i ? "is-dim" : ""}`}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
            >
              <span className="cat-num">{String(i + 1).padStart(2, "0")}</span>
              <span className="cat-main">
                <span className="cat-name display" data-text={c.name}>{c.name}</span>
                <span className="cat-meta">
                  {c.brands.length} brand{c.brands.length === 1 ? "" : "s"}
                  <span aria-hidden="true"> · </span>
                  {c.brands.map((b) => b.name).join(", ")}
                </span>
              </span>
              <span className="cat-logos" aria-hidden="true">
                {c.brands.slice(0, 3).map((b) =>
                  b.logo ? (
                    <span key={b.name} className="cat-logo">
                      <Image src={b.logo} alt="" fill sizes="72px" className="object-contain p-1.5" />
                    </span>
                  ) : null,
                )}
              </span>
              {c.image && (
                <span className="cat-thumb" aria-hidden="true">
                  <Image src={c.image} alt="" fill sizes="96px" className="object-cover" />
                </span>
              )}
              <span className="cat-arrow" aria-hidden="true"><ArrowIcon className="size-5" /></span>
            </Link>
          </li>
        ))}
      </ol>

      {/* the photo that follows the pointer (computers only) */}
      <div ref={float} className={`cat-float ${hover !== null ? "is-on" : ""}`} aria-hidden="true">
        {items.map((c, i) =>
          c.image ? (
            <span key={c.slug} className={`cat-float-img ${hover === i ? "is-on" : ""}`}>
              <Image src={c.image} alt="" fill sizes="300px" className="object-cover" />
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}
