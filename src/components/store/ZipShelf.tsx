"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import type { BagCategory } from "./BagShelf";
import { lookFor } from "./categoryLook";
import { listenForUnlock, playZip, setZipSound, zipSoundStore } from "./zipSound";
import "./zip.css";

const SHOWN = 3;
/** When the zip starts to run after the bag begins to tip (matches the CSS). */
const ZIP_DELAY = 0.45;
type Variant = "duffel" | "envelope";

const Star = () => (
  <svg viewBox="-10 -10 20 20" aria-hidden="true">
    <path d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z" />
  </svg>
);

/** The printed side: what you see when the bag stands in front of you. */
function Front({ variant, name, count }: { variant: Variant; name: string; count: string }) {
  const label = (
    <span className="zb-label" style={{ ["--chars" as string]: Math.max(4, name.length) }}>
      <span className="zb-mark">VYBECAI <Star /></span>
      <span className="zb-name">{name}</span>
      <span className="zb-count">{count}</span>
    </span>
  );
  if (variant === "duffel") {
    return (
      <div className="zb-art zb-front" aria-hidden="true">
        <span className="zb-strap zb-strap-s" />
        <span className="zb-strap zb-strap-e" />
        <span className="zb-ring zb-ring-s" />
        <span className="zb-ring zb-ring-e" />
        {label}
      </div>
    );
  }
  return (
    <div className="zb-art zb-front" aria-hidden="true">
      <svg className="zb-flap" viewBox="0 0 100 60" preserveAspectRatio="none">
        <path className="zb-flap-fill" d="M0 0H100V9L50 33L0 9Z" />
        <path className="zb-flap-line" d="M0 9L50 33L100 9" />
        <path className="zb-flap-stitch" d="M3 11.6L50 34.6L97 11.6" />
      </svg>
      <span className="zb-seal"><Star /></span>
      {label}
    </div>
  );
}

/** The zip along the top: the opening, the closed teeth ahead of the slider, and the slider. */
function Zip() {
  return (
    <span className="zb-zip">
      <span className="zb-mouth" />
      <span className="zb-shut" />
      <span className="zb-slider">
        <span className="zb-pull" />
      </span>
    </span>
  );
}

function Bag({ c, i, variant, isOpen, onOpen, onClose }: {
  c: BagCategory; i: number; variant: Variant; isOpen: boolean; onOpen: () => void; onClose: () => void;
}) {
  const look = lookFor(c.slug, i, c.color);
  const tags = c.brands.slice(0, SHOWN);
  const k = tags.length;
  const n = c.brands.length;
  const count = isOpen ? "Open →" : `${n} brand${n === 1 ? "" : "s"} inside →`;
  return (
    <li
      className={`zp-unit${isOpen ? " is-open" : ""}`}
      style={{ ["--i" as string]: i, ["--bag" as string]: look.bg, ["--bag-text" as string]: look.text }}
      onPointerEnter={(e) => e.pointerType === "mouse" && onOpen()}
      onPointerLeave={(e) => e.pointerType === "mouse" && onClose()}
      // keyboard only: a tap also focuses the link, and that must not count as the first tap
      onFocus={(e) => (e.target as HTMLElement).matches(":focus-visible") && onOpen()}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && onClose()}
    >
      <div className="zp-drop">
        <div className="zb-stage">
          <Link
            href={`/c/${c.slug}`}
            className="zb-hit"
            aria-label={`${c.name}: ${n} brand${n === 1 ? "" : "s"}`}
            onClick={(e) => {
              // touch screens: the first tap opens the bag, the second opens the category
              if (!isOpen && !matchMedia("(hover: hover)").matches) {
                e.preventDefault();
                onOpen();
              }
            }}
          />
          {/* the bag in 3D: front, a rounded shoulder, and the top with the zip */}
          <div className="zb-scene">
            <div className="zb-obj">
              <div className="zb-face zb-F">
                <Front variant={variant} name={c.name} count={count} />
                <div className="zb-face zb-B">
                  <div className="zb-art zb-shoulder" aria-hidden="true">
                    {variant === "duffel" && (<><span className="zb-strap zb-strap-s" /><span className="zb-strap zb-strap-e" /></>)}
                  </div>
                  <div className="zb-face zb-T">
                    <div className="zb-art zb-top" aria-hidden="true">
                      {variant === "duffel" && (<><span className="zb-strap zb-strap-s" /><span className="zb-strap zb-strap-e" /></>)}
                      <Zip />
                    </div>
                    {variant === "duffel" && (
                      <div className="zb-handle" aria-hidden="true">
                        <svg viewBox="0 0 100 60" preserveAspectRatio="none">
                          <path className="zb-handle-band" d="M8 60C8 6 92 6 92 60" />
                          <path className="zb-handle-hi" d="M8 60C8 6 92 6 92 60" />
                          <path className="zb-handle-stitch" d="M8 60C8 6 92 6 92 60" />
                        </svg>
                      </div>
                    )}
                    {/* the brands stand in the opening and always face you */}
                    <div className="zb-rise">
                      <ul className="zp-tags" aria-label={`Brands in ${c.name}`}>
                        {tags.map((b, j) => {
                          const off = j - (k - 1) / 2;
                          return (
                            <li key={b.slug} className="contents">
                              <Link
                                href={`/b/${b.slug}?c=${c.slug}`}
                                className="zp-tag"
                                tabIndex={isOpen ? 0 : -1}
                                style={{ ["--c" as string]: off, ["--ac" as string]: Math.abs(off), ["--j" as string]: j }}
                                aria-label={`${b.name} in ${c.name}`}
                              >
                                {b.logo ? (
                                  <span className="zp-logo"><Image src={b.logo} alt="" fill sizes="140px" className="object-contain" /></span>
                                ) : (
                                  <span className="zp-tag-name">{b.name}</span>
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <span className="zp-shadow" aria-hidden="true" />
      </div>
    </li>
  );
}

/**
 * Categories as leather zip bags, in two styles to compare:
 *   duffel   — a leather weekender bag, zip along the top, a handle
 *   envelope — a slim leather envelope pouch, zip along the top
 * Hover a bag (on a phone: tap it) and it tips toward you so you look down on it from above,
 * the zip runs open with its sound and the brands rise out of it. On a phone the second tap
 * opens the category.
 */
export default function ZipShelf({ items, variant }: { items: BagCategory[]; variant: Variant }) {
  const root = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [inView, setInView] = useState(false);
  const sound = useSyncExternalStore(zipSoundStore.subscribe, zipSoundStore.get, zipSoundStore.server);

  useEffect(() => listenForUnlock(), []);

  // the bags drop onto the shelf the first time it comes into view
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setInView(true);
        io.disconnect();
      }
    }, { threshold: 0.3 });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  // a tap anywhere outside the shelf zips the open bag shut
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        setOpen(null);
        playZip(false);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  if (!items.length) return null;

  return (
    <div className="zp-wrap">
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => setZipSound(!sound)}
          aria-pressed={sound}
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-semibold tracking-[0.14em] text-muted uppercase transition-colors hover:text-ink"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
            {sound ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
          </svg>
          Sound {sound ? "on" : "off"}
        </button>
      </div>
      <ul ref={root} className={`zp-row zp-${variant}${inView ? " is-in" : ""}`} aria-label="Categories" style={{ ["--n" as string]: items.length }}>
        {items.map((c, i) => (
          <Bag
            key={c.slug}
            c={c}
            i={i}
            variant={variant}
            isOpen={open === c.slug}
            onOpen={() => {
              if (open === c.slug) return;
              setOpen(c.slug);
              playZip(true, ZIP_DELAY);
            }}
            onClose={() => {
              if (open !== c.slug) return;
              setOpen(null);
              playZip(false);
            }}
          />
        ))}
      </ul>
    </div>
  );
}
