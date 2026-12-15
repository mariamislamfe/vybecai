"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Countdown from "./Countdown";
import { makeShape, drawSplat, drawShot, drawFling, shade, type Splat, type Ball, type Shape } from "@/lib/splat";
import "./hero.css";

const C = { mocha: "#474329", olive: "#8F8A5C", pink: "#F675B4", pinkDeep: "#E0479A", pinkSoft: "#F9A3CB" } as const;
const SLOGAN = "YOUR WORLD, YOUR VYBE";
/** The intro plays on every fresh load of the home page; coming back to it from
 *  inside the site (client navigation) shows the landed logo instead. */
let introDone = false;

/* fx, fy, size (fraction of unit), colour, delay — where the paint lands */
const INTRO_SHOTS: [number, number, number, keyof typeof C, number][] = [
  [0.22, 0.4, 0.13, "pink", 0],
  [0.78, 0.66, 0.1, "pinkDeep", 20],
  [0.88, 0.22, 0.07, "mocha", 50],
  [0.1, 0.8, 0.055, "mocha", 70],
  [0.94, 0.88, 0.045, "pink", 90],
  [0.07, 0.17, 0.04, "pinkSoft", 110],
  [0.56, 0.13, 0.03, "pink", 40],
];

export default function Hero({ countdown }: { countdown: { at: string; label: string } | null }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = root.current!;
    const q = <T extends Element>(s: string) => hero.querySelector(s) as T;
    const stage = q<HTMLDivElement>(".hero-stage");
    const logo = q<HTMLDivElement>(".hero-logo");
    const script = q<HTMLImageElement>(".hero-script");
    const logoScroll = q<HTMLDivElement>(".hero-logo-scroll");
    const logoSpin = q<HTMLDivElement>(".hero-logo-spin");
    const spark = q<SVGSVGElement>(".hero-spark");
    const slogan = q<HTMLParagraphElement>(".hero-slogan");
    const cta = q<HTMLDivElement>(".hero-cta");
    const foot = q<HTMLDivElement>(".hero-foot");
    const hint = q<HTMLSpanElement>(".hero-hint");
    const cSplats = q<HTMLCanvasElement>(".hero-splats");
    const cBalls = q<HTMLCanvasElement>(".hero-balls");
    const ctx = cSplats.getContext("2d")!;
    const bctx = cBalls.getContext("2d")!;
    const baked = document.createElement("canvas");
    const kctx = baked.getContext("2d")!;
    const html = document.documentElement;

    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = introDone;

    const MAX_SPLATS = 18;
    let W = 0, H = 0, unit = 0, dpr = 1;
    const splats: Splat[] = [];
    const active: Splat[] = [];
    const balls: Ball[] = [];
    let raf = 0;
    let seed = 1;
    let userShots = 0;
    let disposed = false;
    const timers: { at: number; fn: () => void; done?: boolean }[] = [];
    let safety: ReturnType<typeof setTimeout> | undefined;
    let beatsStart = 0, beatsRaf = 0;

    function resize() {
      const r = hero.getBoundingClientRect();
      W = r.width; H = r.height;
      unit = Math.min(W, H) * (W < 700 ? 1.05 : 0.82);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [cSplats, cBalls, baked]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      rebake();
      kick();
    }
    function rebake() {
      kctx.setTransform(1, 0, 0, 1, 0, 0);
      kctx.clearRect(0, 0, baked.width, baked.height);
      kctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const s of splats) drawSplat(kctx, s, 1e4, W, H, unit);
    }
    function pickColor() {
      const r = Math.random();
      return r < 0.42 ? C.pink : r < 0.62 ? C.pinkDeep : r < 0.86 ? C.mocha : r < 0.94 ? C.olive : C.pinkSoft;
    }
    function addSplat(fx: number, fy: number, fr: number, color: string, dir: number, now: number, shape?: Shape) {
      active.push({
        fx, fy, fr, color, alpha: 1,
        inner: color === C.mocha || color === C.olive ? shade(color, 0.14) : shade(color, -0.12),
        shape: shape || makeShape(seed++ * 7919 + ((Math.random() * 1e6) | 0), dir),
        born: now, mode: "grow",
      });
      while (splats.length + active.filter((a) => a.mode === "grow").length > MAX_SPLATS && splats.length) {
        const old = splats.shift()!;
        old.mode = "fade"; old.fadeStart = now; old.born = -1e6;
        active.unshift(old);
        rebake();
      }
    }
    function shoot(x: number, y: number) {
      const now = performance.now();
      const fr = 0.05 + Math.random() * 0.06;
      const color = pickColor();
      const R = fr * unit;
      const sx = x + (x - W * 0.5) * 0.35 + (Math.random() - 0.5) * 60;
      const sy = y + H * 0.3;
      balls.push({
        kind: "shot", sx, sy, tx: x, ty: y, r0: Math.max(34, Math.min(80, W * 0.06)), r1: Math.max(5, R * 0.16),
        color, lo: shade(color, -0.4), start: now, dur: 230, fr, shake: 3 + fr * 20,
        ang: Math.atan2(y - sy, x - sx), dir: Math.atan2(y - sy, x - sx),
      });
      kick();
    }
    function fling(fromX: number, fromY: number, x: number, y: number, o: { fr: number; color: string; delay: number; shape?: Shape }) {
      const ang = Math.atan2(y - fromY, x - fromX);
      balls.push({
        kind: "fling", sx: fromX, sy: fromY, tx: x, ty: y, r0: 0, r1: Math.max(5, o.fr * unit * 0.3), color: o.color, lo: o.color,
        start: performance.now() + o.delay, dur: 140 + Math.hypot(x - fromX, y - fromY) * 0.28, fr: o.fr, shake: 0, ang, dir: ang, shape: o.shape,
      });
      kick();
    }

    let shakeUntil = 0, shakeAmp = 0;
    const shake = (a: number) => { shakeAmp = Math.max(shakeAmp, a); shakeUntil = performance.now() + 220; };

    function kick() { if (!raf && !disposed) raf = requestAnimationFrame(frame); }
    function frame(now: number) {
      raf = 0;
      let more = false;
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, cBalls.width, cBalls.height);
      if (balls.length) {
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i];
          const p = (now - b.start) / b.dur;
          if (p < 0) { more = true; continue; }
          if (p >= 1) {
            balls.splice(i, 1);
            addSplat(b.tx / W, b.ty / H, b.fr, b.color, b.dir, now, b.shape);
            if (b.shake) shake(Math.min(7, b.shake));
            continue;
          }
          if (b.kind === "shot") drawShot(bctx, b, p);
          more = true;
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cSplats.width, cSplats.height);
      ctx.drawImage(baked, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = active.length - 1; i >= 0; i--) {
        const s = active[i];
        if (s.mode === "fade") {
          s.alpha = 1 - (now - (s.fadeStart ?? now)) / 700;
          if (s.alpha <= 0) { active.splice(i, 1); continue; }
          drawSplat(ctx, s, 1e4, W, H, unit);
          more = true;
          continue;
        }
        if (drawSplat(ctx, s, (now - s.born) / 1000, W, H, unit)) {
          active.splice(i, 1);
          splats.push(s);
          kctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawSplat(kctx, s, 1e4, W, H, unit);
        } else more = true;
      }
      for (const b of balls) {
        if (b.kind !== "fling") continue;
        const p = (now - b.start) / b.dur;
        if (p > 0 && p < 1) drawFling(ctx, b, p);
      }
      if (now < shakeUntil) {
        const a = shakeAmp * ((shakeUntil - now) / 220);
        stage.style.translate = `${(Math.random() - 0.5) * a}px ${(Math.random() - 0.5) * a}px`;
        more = true;
      } else if (shakeAmp) { shakeAmp = 0; stage.style.translate = ""; }
      if (more) kick();
    }

    function buildLogo(depth3d: boolean) {
      const m = document.createElement("canvas").getContext("2d")!;
      m.font = `200px ${getComputedStyle(document.body).getPropertyValue("--font-anton") || "Anton"}`;
      const t = m.measureText("VYBECAI");
      const x = -t.actualBoundingBoxLeft, y = -t.actualBoundingBoxAscent;
      const w = t.actualBoundingBoxLeft + t.actualBoundingBoxRight;
      const h = t.actualBoundingBoxAscent + t.actualBoundingBoxDescent;
      const vb = `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`;
      const layer = (cls: string, z: number, fill = "") =>
        `<svg class="${cls}" viewBox="${vb}" preserveAspectRatio="none"${z ? ` style="transform:translateZ(${z}px)"` : ""}><text x="0" y="0" style="font-family:var(--font-anton)" font-size="200"${fill ? ` fill="${fill}"` : ""}>VYBECAI</text></svg>`;
      // During the spin the letters have real depth (8 slices; more overflows GPU memory on
      // some phones). Once it lands, the slices go and the logo is one flat vector.
      let markup = "";
      if (depth3d) for (let i = 8; i >= 1; i--) markup += layer("side", -i * 3, mixHex("#2E2A16", "#15130A", i / 8));
      markup += layer("face", 0);
      logo.querySelectorAll("svg").forEach((s) => s.remove());
      logo.insertAdjacentHTML("afterbegin", markup);
      logo.classList.add("is-ready");
      logo.classList.toggle("is-3d", depth3d);
    }
    function flatten() {
      logo.querySelectorAll("svg.side").forEach((s) => s.remove());
      logo.classList.remove("is-3d");
    }
    function mixHex(a: string, b: string, k: number) {
      const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
      const c = (s: number) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
      return `rgb(${c(16)},${c(8)},${c(0)})`;
    }

    function later(ms: number, fn: () => void) {
      timers.push({ at: ms, fn });
      if (!beatsRaf) beatsRaf = requestAnimationFrame(runBeats);
    }
    function runBeats(now: number) {
      beatsRaf = 0;
      if (disposed) return;
      const t = now - beatsStart;
      for (const b of timers.filter((b) => !b.done && b.at <= t)) { b.done = true; b.fn(); }
      if (timers.some((b) => !b.done)) beatsRaf = requestAnimationFrame(runBeats);
    }

    const chars = () => slogan.querySelectorAll<HTMLElement>(".c");

    function finalState() {
      logo.classList.remove("is-held");
      script.style.transition = "none";
      script.classList.add("is-in");
      chars().forEach((c) => (c.style.transform = "none"));
      cta.classList.add("is-in");
      foot.classList.add("is-in");
      html.classList.remove("is-intro");
      const now = performance.now() - 1e5;
      const lr = logo.getBoundingClientRect(), hr = hero.getBoundingClientRect();
      const cx = lr.left - hr.left + lr.width / 2, cy = lr.top - hr.top + lr.height / 2;
      for (const [fx, fy, fr, col] of INTRO_SHOTS) addSplat(fx, fy, fr, C[col], Math.atan2(fy * H - cy, fx * W - cx), now);
      kick();
    }

    function playIntro() {
      beatsStart = performance.now();
      const T0 = 100;
      const EASE = "cubic-bezier(.16,1,.3,1)";
      logo.classList.add("is-held");
      html.classList.add("is-intro");

      spark.animate([
        { transform: "scale(0) rotate(-120deg)", opacity: 1, offset: 0, easing: "cubic-bezier(.34,1.56,.64,1)" },
        { transform: "scale(1) rotate(0deg)", opacity: 1, offset: 0.55, easing: "cubic-bezier(.5,0,.75,0)" },
        { transform: "scale(.62) rotate(25deg)", opacity: 1, offset: 0.82, easing: EASE },
        { transform: "scale(2.6) rotate(70deg)", opacity: 0, offset: 1 },
      ], { duration: 820, delay: T0, fill: "both" });

      const SPIN_AT = T0 + 640, SPIN = 1150, LAND = SPIN_AT + SPIN * 0.72;
      const spin = logoSpin.animate([
        { offset: 0, transform: "rotateY(-400deg) scale(.8)", easing: "cubic-bezier(.12,.62,.32,1)" },
        { offset: 0.72, transform: "rotateY(6deg) scale(1)", easing: "cubic-bezier(.45,0,.35,1)" },
        { offset: 1, transform: "rotateY(0deg) scale(1)" },
      ], { duration: SPIN, delay: SPIN_AT, fill: "both" });
      later(SPIN_AT, () => logo.classList.remove("is-held"));
      // landed: release the held fill and drop the depth, the logo rests flat
      spin.finished.then(() => { spin.cancel(); flatten(); }).catch(() => {});

      let shapes: Shape[] = [];
      later(T0 + 200, () => {
        const lr = logo.getBoundingClientRect(), hr = hero.getBoundingClientRect();
        const cx = lr.left - hr.left + lr.width / 2, cy = lr.top - hr.top + lr.height / 2;
        shapes = INTRO_SHOTS.map(([fx, fy]) => makeShape(seed++ * 7919 + 17, Math.atan2(fy * H - cy, fx * W - cx)));
      });

      later(LAND, () => {
        logo.animate([
          { transform: "scale(1)" },
          { transform: "scale(.955)", offset: 0.22, easing: EASE },
          { transform: "scale(1)" },
        ], { duration: 650, easing: "cubic-bezier(.3,0,.2,1)" });
        shake(7);
        const lr = logo.getBoundingClientRect(), hr = hero.getBoundingClientRect();
        const cx = lr.left - hr.left + lr.width / 2, cy = lr.top - hr.top + lr.height / 2;
        INTRO_SHOTS.forEach(([fx, fy, fr, col, d], i) => {
          const x = fx * W, y = fy * H, a = Math.atan2(y - cy, x - cx);
          fling(cx + Math.cos(a) * lr.width * 0.18, cy + Math.sin(a) * lr.height * 0.25, x, y, { fr, color: C[col], delay: d, shape: shapes[i] });
        });
      });

      later(LAND + 180, () => {
        script.style.transition = "clip-path .5s cubic-bezier(.65,0,.35,1)";
        script.classList.add("is-in");
        script.animate([
          { transform: "rotate(-5deg) scale(1.14)" },
          { transform: "rotate(0deg) scale(1)" },
        ], { duration: 750, easing: EASE });
      });
      later(LAND + 520, () => {
        chars().forEach((c, i) => {
          c.animate([{ transform: "translateY(115%)" }, { transform: "translateY(0)" }],
            { duration: 650, delay: i * 20, easing: EASE, fill: "forwards" });
        });
      });
      later(LAND + 820, () => { cta.classList.add("is-in"); html.classList.remove("is-intro"); });
      later(LAND + 1120, () => {
        foot.classList.add("is-in");
        introDone = true;
      });
      // Safety net: if the browser stops drawing frames (battery saver, a stalled tab),
      // never leave the page hidden behind the intro. Run every remaining beat now.
      safety = setTimeout(() => {
        if (disposed) return;
        for (const b of timers) if (!b.done) { b.done = true; b.fn(); }
        for (const a of hero.getAnimations({ subtree: true })) { try { a.finish(); } catch { /* infinite loops can't finish */ } }
        flatten();
      }, LAND + 3500);
    }

    /* interaction */
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest("a, button")) return;
      const r = hero.getBoundingClientRect();
      shoot(e.clientX - r.left, e.clientY - r.top);
      if (++userShots === 1) hint.classList.add("is-gone");
    };
    let scrollQueued = false, lastP = -1;
    const onScroll = () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        const p = Math.min(1, Math.max(0, window.scrollY / (H * 0.85)));
        if (p === lastP) return;
        lastP = p;
        if (reduceMotion) { stage.style.opacity = String(1 - p); return; }
        const e = p * p * (3 - 2 * p);
        // a calm lift and shrink, no turning
        logoScroll.style.transform = p ? `translate3d(0, ${(-e * 8).toFixed(2)}vh, 0) scale(${(1 - e * 0.14).toFixed(3)})` : "";
        stage.style.opacity = String(Math.max(0, 1 - e * 1.25));
        cSplats.style.transform = p ? `translate3d(0, ${(e * H * 0.22).toFixed(1)}px, 0) scale(${(1 + e * 0.08).toFixed(3)})` : "";
      });
    };
    let resizeT: ReturnType<typeof setTimeout>;
    const onResize = () => { clearTimeout(resizeT); resizeT = setTimeout(() => { resize(); onScroll(); }, 120); };

    hero.addEventListener("pointerdown", onDown);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);

    resize();
    const fontReady = document.fonts?.load ? document.fonts.load(`200px ${getComputedStyle(document.body).getPropertyValue("--font-anton")}`) : Promise.resolve();
    let onVis: (() => void) | null = null;
    Promise.race([fontReady, new Promise((r) => setTimeout(r, 2500))]).then(() => {
      if (disposed) return;
      const intro = !(reduceMotion || seen);
      buildLogo(intro);
      if (!intro) { finalState(); return; }
      if (document.visibilityState === "visible") playIntro();
      else {
        onVis = () => { if (document.visibilityState === "visible") { document.removeEventListener("visibilitychange", onVis!); playIntro(); } };
        document.addEventListener("visibilitychange", onVis);
      }
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(beatsRaf);
      clearTimeout(resizeT);
      clearTimeout(safety);
      hero.removeEventListener("pointerdown", onDown);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      if (onVis) document.removeEventListener("visibilitychange", onVis);
      html.classList.remove("is-intro");
      // free the canvases' backing stores
      for (const c of [cSplats, cBalls, baked]) { c.width = 0; c.height = 0; }
    };
  }, []);

  const words = SLOGAN.split(" ");
  return (
    <section ref={root} className="hero" aria-label="VYBECAI">
      <canvas className="hero-splats" aria-hidden="true" />
      <div className="hero-stage">
        <div className="hero-logo-scroll">
          <svg className="hero-spark" viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 0C53 35 65 47 100 50C65 53 53 65 50 100C47 65 35 53 0 50C35 47 47 35 50 0Z" />
          </svg>
          <div className="hero-logo-spin">
            <h1 className="sr-only">VYBECAI</h1>
            <div className="hero-logo" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element -- sits exactly over the vector wordmark */}
              <img className="hero-script" src="/brand/cai-script.webp" alt="" width={933} height={666} decoding="async" fetchPriority="high" />
            </div>
          </div>
        </div>
        <p className="hero-slogan" aria-label={SLOGAN}>
          {words.map((w, wi) => (
            <span key={wi} aria-hidden="true">
              {wi > 0 && <span className="sp" />}
              <span className="w">
                {[...w].map((ch, i) => (
                  <span key={i} className="c">{ch}</span>
                ))}
              </span>
            </span>
          ))}
        </p>
        <div className="hero-cta">
          {countdown && <Countdown to={countdown.at} label={countdown.label} />}
          <Link href="#categories" className="btn btn-solid">Shop categories</Link>
        </div>
      </div>
      <canvas className="hero-balls" aria-hidden="true" />
      <div className="hero-foot">
        <span className="hero-foot-meta">Local brands <i>·</i> One bag <i>·</i> Cash on delivery</span>
        <span className="hero-hint">
          <span className="hero-dot" aria-hidden="true" />
          <span className="hero-hint-desk">Click anywhere to splash your vybe</span>
          <span className="hero-hint-touch">Tap anywhere to splash your vybe</span>
        </span>
        <span className="hero-foot-scroll">Scroll ↓</span>
      </div>
    </section>
  );
}
