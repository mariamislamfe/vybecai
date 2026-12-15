"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowIcon, BackIcon } from "./Icons";
import "./rack.css";

export type RackCategory = {
  slug: string;
  name: string;
  tagline: string | null;
  image: string | null;
  brands: { name: string; logo: string | null }[];
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const PAD = 12;
const GAP = 0.18; // space between hangers, as a share of a hanger's width

/** A hanger's width: as big as the screen allows, smaller when many categories share the rail. */
function sizeFor(cw: number, n: number) {
  const base = cw < 640 ? 170 : cw < 1100 ? 240 : 290;
  const fit = (cw - PAD * 2) / (n * (1 + GAP));
  return Math.round(Math.max(Math.min(base, fit), Math.min(base, 120)));
}

/**
 * Two ways to hang them. Few categories: spaced along the rail, the one in front faces you and
 * the others turn slightly towards it. Many: packed tight like a real rack, the one in front opens up.
 */
function layout(n: number, a: number, W: number, cw: number) {
  const gap = W * GAP;
  if (n * (W + gap) <= cw - PAD * 2 + 1) {
    const slot = W + gap, off = (cw - n * slot) / 2;
    return {
      x: (i: number) => off + i * slot + gap / 2,
      turn: (i: number) => (i === a ? 0 : i < a ? 18 : -18),
      at: (px: number) => Math.floor((px - off) / slot),
      packed: false,
    };
  }
  const packed = W * 0.25;
  const widths = Array.from({ length: n }, (_, i) => (i === a ? W + gap * 2 : packed));
  const lefts: number[] = [];
  let x = 0;
  for (const w of widths) { lefts.push(x); x += w; }
  const total = x;
  const centre = (i: number) => lefts[i] + widths[i] / 2;
  const off = cw >= 640 ? (cw - total) * (n > 1 ? a / (n - 1) : 0) : Math.min(PAD, Math.max(cw - total - PAD, cw * 0.55 - centre(a)));
  return {
    x: (i: number) => off + centre(i) - W / 2,
    turn: (i: number) => (i === a ? 0 : i < a ? 64 : -64),
    at: (px: number) => Math.round(Math.max(0, Math.min(1, px / cw)) * (n - 1)),
    packed: true,
  };
}

/**
 * The categories, each on its own hanger on a steel rail. Move the mouse along it, swipe it, or
 * use the arrows: the one in front turns to face you; tap it again to step inside.
 */
export default function Rack({ items }: { items: RackCategory[] }) {
  const n = items.length;
  const [a, setA] = useState(0);
  const [cw, setCw] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const prevA = useRef(a);
  const drag = useRef<{ x: number; a: number; moved: boolean } | null>(null);
  const reduce = useRef(false);

  useIsoLayout(() => {
    const el = stage.current!;
    reduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ro = new ResizeObserver(() => setCw(el.clientWidth));
    ro.observe(el);
    setCw(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // the hangers that moved sway on the rail, in the direction of travel
  useEffect(() => {
    const from = prevA.current;
    prevA.current = a;
    if (from === a || reduce.current || !stage.current) return;
    const dir = a > from ? 1 : -1;
    stage.current.querySelectorAll<HTMLElement>(".rk-sway").forEach((s, i) => {
      if (i < Math.min(from, a) - 1 || i > Math.max(from, a) + 1) return;
      const amp = i === a ? 3 : 2;
      s.animate(
        [
          { transform: "rotate(0deg)" },
          { transform: `rotate(${-dir * amp}deg)` },
          { transform: `rotate(${dir * amp * 0.55}deg)` },
          { transform: `rotate(${-dir * amp * 0.2}deg)` },
          { transform: "rotate(0deg)" },
        ],
        { duration: 1100, easing: "ease-out" },
      );
    });
  }, [a]);

  if (!n) return null;
  const width = cw || 360;
  const W = sizeFor(width, n);
  const H = Math.round(W * 1.3);
  const hangerH = Math.round(W * 0.34);
  const L = layout(n, a, W, width);
  const cur = items[a];
  const pick = (i: number) => setA(Math.max(0, Math.min(n - 1, i)));

  const onPointerMove = (e: React.PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    if (e.pointerType === "mouse") { pick(L.at(e.clientX - r.left)); return; }
    const d = drag.current;
    if (!d) return;
    const dx = d.x - e.clientX;
    if (Math.abs(dx) > 8) d.moved = true;
    if (d.moved) pick(d.a + Math.round(dx / (L.packed ? W * 0.32 : W * 0.7)));
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") drag.current = { x: e.clientX, a, moved: false };
  };
  const endDrag = () => { setTimeout(() => { drag.current = null; }, 0); };
  const onClickCat = (i: number) => (e: React.MouseEvent) => {
    // first tap brings it forward, the next one goes in (a mouse already brought it forward on hover)
    if (drag.current?.moved || i !== a) {
      e.preventDefault();
      if (!drag.current?.moved) pick(i);
    }
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(n - 1, a + step));
    pick(next);
    stage.current?.querySelectorAll<HTMLAnchorElement>("a.rk-el")[next]?.focus({ preventScroll: true });
  };

  return (
    <div className="rk">
      <div
        ref={stage}
        className="rk-stage"
        style={{ height: hangerH + H + 70, ["--rk-w" as string]: `${W}px` }}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
      >
        <div className="rk-rail" aria-hidden="true" />
        <ul className="rk-list" aria-label="Categories on the rack">
          {items.map((c, i) => {
            const d = Math.abs(i - a);
            const front = i === a;
            return (
              <li key={c.slug} className="contents">
                <Link
                  href={`/c/${c.slug}`}
                  className={`rk-el rk-piece${front ? " is-front" : ""}`}
                  style={{
                    width: W,
                    zIndex: 100 - d,
                    transform: `translate3d(${L.x(i)}px,0,${front ? 40 : 0}px) rotateY(${L.turn(i)}deg)`,
                    ["--rk-shade" as string]: front ? 0 : L.packed ? Math.min(0.3, 0.12 + d * 0.02) : 0.1,
                  }}
                  onClick={onClickCat(i)}
                  onFocus={() => pick(i)}
                  aria-label={`${c.name}: ${c.brands.length} brand${c.brands.length === 1 ? "" : "s"}, ${c.brands.map((b) => b.name).join(", ")}`}
                  draggable={false}
                >
                  <span className="rk-sway">
                    <svg className="rk-hanger" viewBox="0 0 100 36" style={{ height: hangerH }} aria-hidden="true">
                      <path d="M50 21V14c0-3.2 2.4-4.6 4.6-5.6 2.4-1.1 3.4-2.6 3.4-4.4C58 1.8 56.2 0 54 0s-4 1.6-4 3.6" />
                      <path d="M50 21 5.5 32.4c-2.6.7-2.2 3.1.5 3.1h88c2.7 0 3.1-2.4.5-3.1Z" />
                    </svg>
                    <span className="rk-card" style={{ height: H }}>
                      {c.image && (
                        <Image src={c.image} alt="" fill sizes={`${W}px`} quality={75} className="object-cover" draggable={false} />
                      )}
                      <span className="rk-veil" aria-hidden="true" />
                      <span className="rk-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                      <span className="rk-name" aria-hidden="true">{c.name}</span>
                      <span className="rk-shade" aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rk-caption wrap">
        {n > 1 && (
          <button type="button" className="rk-nav" onClick={() => pick(a - 1)} disabled={a === 0} aria-label="Previous category">
            <BackIcon />
          </button>
        )}
        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          <p className="eyebrow text-[10px] text-muted">
            {cur.brands.length} brand{cur.brands.length === 1 ? "" : "s"}
            <span aria-hidden="true"> · </span>
            {cur.brands.map((b) => b.name).join(" · ")}
          </p>
          <p className="display mt-2 truncate text-[clamp(28px,4vw,48px)]">{cur.name}</p>
          {cur.tagline && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{cur.tagline}</p>}
          <Link href={`/c/${cur.slug}`} className="rk-link">Shop {cur.name.toLowerCase()} <ArrowIcon className="size-3.5" /></Link>
        </div>
        {n > 1 && (
          <button type="button" className="rk-nav" onClick={() => pick(a + 1)} disabled={a === n - 1} aria-label="Next category">
            <ArrowIcon />
          </button>
        )}
      </div>
    </div>
  );
}
