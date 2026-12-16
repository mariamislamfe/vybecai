"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import CategoryArt, { lookFor } from "./CategoryArt";
import { ArrowIcon } from "./Icons";
import "./rack.css";

export type RackCategory = {
  slug: string;
  name: string;
  tagline: string | null;
  brands: { name: string }[];
};

/* a hanger is a damped pendulum (angles in degrees, time in seconds) */
const STIFF = 46;
const DAMP = 3.2;
const MAX = 13;

/**
 * Each category is a print on a clip hanger along a steel rail. Hangers swing as the mouse
 * brushes past them (in the direction it moves), or with the swipe on a phone. Tap to go in.
 * The animation only runs while something is swinging.
 */
export default function Rack({ items }: { items: RackCategory[] }) {
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const swings = [...el.querySelectorAll<HTMLElement>(".rk-swing")];
    const s = swings.map(() => ({ a: 0, v: 0 }));
    let raf = 0, last = 0;

    const tick = (t: number) => {
      const dt = Math.min(0.032, (t - last) / 1000 || 0.016);
      last = t;
      let moving = false;
      s.forEach((h, i) => {
        h.v += (-STIFF * h.a - DAMP * h.v) * dt;
        h.a = Math.max(-MAX, Math.min(MAX, h.a + h.v * dt));
        if (Math.abs(h.a) > 0.02 || Math.abs(h.v) > 0.05) moving = true;
        else h.a = h.v = 0;
        swings[i].style.transform = `rotate(${h.a.toFixed(3)}deg)`;
      });
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const kick = (i: number, dv: number) => {
      s[i].v = Math.max(-55, Math.min(55, s[i].v + dv));
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };

    // the mouse brushes the hangers it passes (pushing the bottom of the card with it)
    let px = 0, pt = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      const vx = pt && now - pt < 80 ? (e.clientX - px) / Math.max(1, now - pt) : 0;
      px = e.clientX; pt = now;
      if (!vx) return;
      swings.forEach((sw, i) => {
        const r = sw.getBoundingClientRect();
        if (e.clientX > r.left - 12 && e.clientX < r.right + 12 && e.clientY > r.top && e.clientY < r.bottom + 12) {
          kick(i, -vx * 28);
        }
      });
    };
    const onLeave = () => { pt = 0; };

    // a swipe along the rail sets everything in view swinging the other way
    const sc = scroller.current!;
    let sx = sc.scrollLeft, st = 0;
    const onScroll = () => {
      const now = performance.now();
      const dx = sc.scrollLeft - sx;
      const v = st && now - st < 100 ? dx / Math.max(1, now - st) : 0;
      sx = sc.scrollLeft; st = now;
      if (v) swings.forEach((_, i) => kick(i, v * 30));
    };

    // the first time the rail comes into view, the hangers settle as if just hung up
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      swings.forEach((_, i) => setTimeout(() => kick(i, i % 2 ? -26 : 30), 120 + i * 140));
    }, { threshold: 0.45 });
    io.observe(el);

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    sc.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      sc.removeEventListener("scroll", onScroll);
    };
  }, []);

  if (!items.length) return null;

  return (
    <div ref={root} className="rk">
      <div ref={scroller} className="rk-scroll">
        <ul className="rk-row" aria-label="Categories">
          {items.map((c, i) => {
            const look = lookFor(c.slug, i);
            return (
              <li key={c.slug} className="rk-item">
                <Link
                  href={`/c/${c.slug}`}
                  className="rk-link"
                  aria-label={`${c.name}: ${c.brands.map((b) => b.name).join(", ")}`}
                  draggable={false}
                >
                  <span className="rk-swing">
                    <svg className="rk-hanger" viewBox="0 0 200 52" aria-hidden="true">
                      <path className="rk-hook" d="M100 40V24c0-5 4-7 8-9 4-2 6-5 6-8 0-4-3-7-7-7s-7 3-7 6" />
                      <rect className="rk-bar" x="4" y="36" width="192" height="10" rx="5" />
                    </svg>
                    <span className="rk-clip rk-clip-s" aria-hidden="true" />
                    <span className="rk-clip rk-clip-e" aria-hidden="true" />
                    <span className="rk-card" style={{ background: look.bg, color: look.text, ["--soft" as string]: look.soft }}>
                      <span className="rk-top" aria-hidden="true">
                        <span>{String(i + 1).padStart(2, "0")}</span>
                        <span>{c.brands.length} brand{c.brands.length === 1 ? "" : "s"}</span>
                      </span>
                      <span className="rk-art">
                        <CategoryArt slug={c.slug} name={c.name} />
                        <span className="rk-go" aria-hidden="true"><span className="rk-go-label">Shop</span> <ArrowIcon className="size-3" /></span>
                      </span>
                      <span className="rk-name" aria-hidden="true">{c.name}</span>
                      <span className="rk-brands" aria-hidden="true">{c.brands.map((b) => b.name).join(" · ")}</span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
