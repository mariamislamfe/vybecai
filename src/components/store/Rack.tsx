"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { egp } from "@/lib/format";
import { ArrowIcon, BackIcon } from "./Icons";
import "./rack.css";

type Item = {
  slug: string;
  name: string;
  price: number;
  fromPrice: boolean;
  image: { url: string; width: number; height: number };
  brand: { name: string; accent: string };
};
export type RackGroupProps = { slug: string; name: string; brands: string[]; items: Item[] };

type El =
  | { kind: "divider"; key: string; n: number; group: RackGroupProps }
  | { kind: "item"; key: string; item: Item; group: RackGroupProps };

const TURN = 64; // degrees a hanging piece is turned when it isn't the one in front
const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Size of a piece for the rack's width: phones, tablets, desktops. */
const pieceWidth = (cw: number) => (cw < 640 ? 148 : cw < 1100 ? 190 : 224);

function layout(els: El[], a: number, W: number, cw: number) {
  const packed = W * 0.25, divider = W * 0.95, gap = W * 0.15;
  const widths = els.map((e, i) => (e.kind === "divider" ? divider : i === a ? W + gap * 2 : packed));
  const centers: number[] = [];
  let x = 0;
  for (const w of widths) { centers.push(x + w / 2); x += w; }
  const total = x;
  // fits: centre it. Too long: slide it along. With a mouse the piece in front follows the
  // pointer across the screen; on a phone it sits a little right of centre so the
  // turned pieces before it (and the first divider) stay in view.
  const pad = 12;
  const off =
    total <= cw ? (cw - total) / 2
    : cw >= 640 ? (cw - total) * (els.length > 1 ? a / (els.length - 1) : 0)
    : Math.min(pad, Math.max(cw - total - pad, cw * 0.62 - centers[a]));
  return { centers, off };
}

/**
 * A clothes rail: every category hangs a round divider, followed by a few of its pieces.
 * The piece in front opens up to face you; the rest stay turned on the rail. Move the mouse
 * along it, drag it with a finger, or use the arrows / keyboard.
 */
export default function Rack({ groups }: { groups: RackGroupProps[] }) {
  const els: El[] = groups.flatMap((g, gi) => [
    { kind: "divider" as const, key: `d-${g.slug}`, n: gi + 1, group: g },
    ...g.items.map((item) => ({ kind: "item" as const, key: item.slug, item, group: g })),
  ]);
  const [a, setA] = useState(() => Math.min(1, els.length - 1));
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

  // the pieces that moved sway on their hangers, in the direction of travel
  useEffect(() => {
    const from = prevA.current;
    prevA.current = a;
    if (from === a || reduce.current || !stage.current) return;
    const dir = a > from ? 1 : -1;
    const lo = Math.min(from, a) - 1, hi = Math.max(from, a) + 1;
    stage.current.querySelectorAll<HTMLElement>(".rk-sway").forEach((s, i) => {
      if (i < lo || i > hi) return;
      const amp = i === a ? 3.2 : 2.2;
      s.animate(
        [
          { transform: "rotate(0deg)" },
          { transform: `rotate(${-dir * amp}deg)` },
          { transform: `rotate(${dir * amp * 0.55}deg)` },
          { transform: `rotate(${-dir * amp * 0.22}deg)` },
          { transform: "rotate(0deg)" },
        ],
        { duration: 1100, easing: "ease-out" },
      );
    });
  }, [a]);

  if (!els.length) return null;
  const W = pieceWidth(cw || 360);
  const H = Math.round(W * 1.3); // the card
  const hangerH = Math.round(W * 0.36);
  const { centers, off } = layout(els, a, W, cw || 360);
  const disc = Math.round(W * 0.58);
  const cur = els[a];

  const pick = (i: number) => setA(Math.max(0, Math.min(els.length - 1, i)));

  const onPointerMove = (e: React.PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    if (e.pointerType === "mouse") {
      const pad = Math.min(80, r.width * 0.06);
      const f = Math.max(0, Math.min(1, (e.clientX - r.left - pad) / (r.width - pad * 2)));
      pick(Math.round(f * (els.length - 1)));
      return;
    }
    const d = drag.current;
    if (!d) return;
    const dx = d.x - e.clientX;
    if (Math.abs(dx) > 8) d.moved = true;
    if (d.moved) pick(d.a + Math.round(dx / (W * 0.32)));
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") drag.current = { x: e.clientX, a, moved: false };
  };
  const endDrag = () => {
    // keep the flag until the click that follows a drag has been swallowed
    setTimeout(() => { drag.current = null; }, 0);
  };
  const onClickEl = (i: number) => (e: React.MouseEvent) => {
    if (drag.current?.moved || i !== a) {
      e.preventDefault();
      if (!drag.current?.moved) pick(i);
    }
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const n = Math.max(0, Math.min(els.length - 1, a + step));
    pick(n);
    stage.current?.querySelectorAll<HTMLAnchorElement>("a.rk-el")[n]?.focus({ preventScroll: true });
  };

  return (
    <div className="rk">
      <div
        ref={stage}
        className="rk-stage"
        style={{ ["--rk-w" as string]: `${W}px` }}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
      >
        <div className="rk-rail" aria-hidden="true" />
        <ul className="rk-list" aria-label="On the rack">
          {els.map((el, i) => {
            const d = Math.abs(i - a);
            const front = i === a;
            if (el.kind === "divider") {
              const x = off + centers[i] - disc / 2;
              return (
                <li key={el.key} className="contents">
                  <Link
                    href={`/c/${el.group.slug}`}
                    className={`rk-el rk-divider${front ? " is-front" : ""}`}
                    style={{ width: disc, height: disc, zIndex: 200 - d, transform: `translate3d(${x}px,0,0) scale(${front ? 1.08 : 1})` }}
                    onClick={onClickEl(i)}
                    onFocus={() => pick(i)}
                    aria-label={`${el.group.name}: ${el.group.brands.join(", ")}`}
                    draggable={false}
                  >
                    <span className="rk-sway">
                      <span className="rk-disc">
                        <span className="rk-hole" aria-hidden="true" />
                        <span className="rk-disc-n">{String(el.n).padStart(2, "0")}</span>
                        <span className="rk-disc-name">{el.group.name}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            }
            const x = off + centers[i] - W / 2;
            const turn = front ? 0 : i < a ? TURN : -TURN;
            return (
              <li key={el.key} className="contents">
                <Link
                  href={`/p/${el.item.slug}`}
                  className={`rk-el rk-piece${front ? " is-front" : ""}`}
                  style={{
                    width: W,
                    zIndex: 200 - d,
                    transform: `translate3d(${x}px,0,${front ? 50 : 0}px) rotateY(${turn}deg)`,
                    ["--rk-shade" as string]: front ? 0 : Math.min(0.3, 0.12 + d * 0.02),
                  }}
                  onClick={onClickEl(i)}
                  onFocus={() => pick(i)}
                  aria-label={`${el.item.name} by ${el.item.brand.name}, ${el.item.fromPrice ? "from " : ""}${egp(el.item.price)}`}
                  draggable={false}
                >
                  <span className="rk-sway">
                    <svg className="rk-hanger" viewBox="0 0 100 36" style={{ height: hangerH }} aria-hidden="true">
                      <path d="M50 21V14c0-3.2 2.4-4.6 4.6-5.6 2.4-1.1 3.4-2.6 3.4-4.4C58 1.8 56.2 0 54 0s-4 1.6-4 3.6" />
                      <path d="M50 21 5.5 32.4c-2.6.7-2.2 3.1.5 3.1h88c2.7 0 3.1-2.4.5-3.1Z" />
                    </svg>
                    <span className="rk-card" style={{ height: H }}>
                      <Image src={el.item.image.url} alt="" fill sizes={`${W}px`} quality={70} className="object-cover" draggable={false} />
                      <span className="rk-shade" aria-hidden="true" />
                      <span className="rk-tag" aria-hidden="true" style={{ background: el.item.brand.accent }} />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rk-caption wrap">
        <button type="button" className="rk-nav" onClick={() => pick(a - 1)} disabled={a === 0} aria-label="Previous on the rack">
          <BackIcon />
        </button>
        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          {cur.kind === "divider" ? (
            <>
              <p className="eyebrow text-[10px] text-muted">
                {cur.group.brands.length} brand{cur.group.brands.length === 1 ? "" : "s"} · {cur.group.brands.join(" · ")}
              </p>
              <p className="display mt-2 truncate text-[clamp(26px,4vw,44px)]">{cur.group.name}</p>
              <Link href={`/c/${cur.group.slug}`} className="rk-link">Shop {cur.group.name.toLowerCase()} <ArrowIcon className="size-3.5" /></Link>
            </>
          ) : (
            <>
              <p className="eyebrow flex flex-wrap items-center justify-center gap-x-2 text-[10px] text-muted">
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span className="size-1.5 rounded-full" style={{ background: cur.item.brand.accent }} aria-hidden="true" />
                  {cur.item.brand.name}
                </span>
                <span className="whitespace-nowrap max-sm:hidden"><span aria-hidden="true">· </span>{cur.group.name}</span>
              </p>
              <p className="mt-2 truncate text-[clamp(18px,2.4vw,26px)] font-semibold" style={{ fontStretch: "112%" }}>{cur.item.name}</p>
              <p className="mt-1 text-sm text-muted">
                {cur.item.fromPrice && "from "}<span dir="ltr" className="text-ink">{egp(cur.item.price)}</span>
              </p>
              <Link href={`/p/${cur.item.slug}`} className="rk-link">View piece <ArrowIcon className="size-3.5" /></Link>
            </>
          )}
        </div>
        <button type="button" className="rk-nav" onClick={() => pick(a + 1)} disabled={a === els.length - 1} aria-label="Next on the rack">
          <ArrowIcon />
        </button>
      </div>
    </div>
  );
}
