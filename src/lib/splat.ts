/* Paintball splat engine (ported from the hero prototype). Client-only. */
export type Shape = ReturnType<typeof makeShapeImpl>;
export type Splat = { fx: number; fy: number; fr: number; color: string; inner: string; alpha: number; shape: Shape; born: number; mode: "grow" | "fade"; fadeStart?: number };
export type Ball = { kind: "shot" | "fling"; sx: number; sy: number; tx: number; ty: number; r0: number; r1: number; color: string; lo: string; start: number; dur: number; fr: number; shake: number; ang: number; dir: number; shape?: Shape };


  const TAU = Math.PI * 2;
  const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
  const easeOutQuad = (t: number) => 1 - (1 - t) * (1 - t);

  export function rng(seed: number) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function angDiff(a: number, b: number) {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  }

  export function shade(hex: string, amt: number) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round(r + (f - r) * p); g = Math.round(g + (f - g) * p); b = Math.round(b + (f - b) * p);
    return `rgb(${r},${g},${b})`;
  }

  /* dir = travel direction of the ball on screen (radians); the paint throws
     further along it, like a real impact at an angle. */
  function makeShapeImpl(seed: number, dir: number) {
    const r = rng(seed);
    const N = 120;
    const harm: { a: number; f: number; p: number }[] = [];
    for (let k = 0; k < 5; k++) harm.push({ a: (0.07 / (k + 1)) * (0.5 + r()), f: k + 2 + Math.floor(r() * 3), p: r() * TAU });
    const spikes: { ang: number; amp: number; w: number }[] = [];
    const nSp = 16 + Math.floor(r() * 10);
    for (let i = 0; i < nSp; i++) {
      // bias half of the tendrils toward the throw direction
      const ang = r() < 0.5 ? dir + (r() - 0.5) * 1.8 : r() * TAU;
      const along = Math.cos(angDiff(ang, dir)) > 0.3;
      spikes.push({ ang, amp: 0.1 + Math.pow(r(), 1.6) * (along ? 0.95 : 0.45), w: 0.014 + r() * 0.03 });
    }
    const pts = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      let rad = 1;
      for (const h of harm) rad += h.a * Math.sin(a * h.f + h.p);
      for (const s of spikes) { const d = angDiff(a, s.ang); rad += s.amp * Math.exp(-(d * d) / (2 * s.w * s.w)); }
      rad *= 1 + 0.2 * Math.max(0, Math.cos(a - dir));
      pts[i * 2] = Math.cos(a) * rad;
      pts[i * 2 + 1] = Math.sin(a) * rad;
    }

    // inner "pooled pigment" blob
    const inner = new Float32Array(N * 2);
    const ip = r() * TAU;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const rad = 0.62 + 0.08 * Math.sin(a * 3 + ip) + 0.05 * Math.sin(a * 5 + ip * 2);
      inner[i * 2] = Math.cos(a) * rad + Math.cos(dir) * 0.08;
      inner[i * 2 + 1] = Math.sin(a) * rad + Math.sin(dir) * 0.08;
    }

    const drops: { a: number; d: number; s: number; e: number }[] = [];
    // a droplet beyond the tip of each strong tendril
    for (const s of spikes) {
      if (s.amp > 0.4 && r() < 0.75) {
        const tip = 1 + s.amp;
        drops.push({ a: s.ang + (r() - 0.5) * 0.05, d: tip + 0.12 + r() * 0.45, s: 0.05 + r() * 0.07, e: 1 + r() * 1.4 });
      }
    }
    const nDrops = 22 + Math.floor(r() * 16);
    for (let i = 0; i < nDrops; i++) {
      const toward = r() < 0.6;
      const a = toward ? dir + (r() - 0.5) * 2.0 : r() * TAU;
      const d = 1.2 + Math.pow(r(), 0.8) * (toward ? 1.7 : 1.0);
      drops.push({ a, d, s: Math.max(0.014, 0.085 - (d - 1.2) * 0.04) * (0.45 + r()), e: r() < 0.4 ? 1.8 + r() * 2.4 : 1 });
    }
    const mist: { a: number; d: number; s: number }[] = [];
    const nMist = 40 + Math.floor(r() * 40);
    for (let i = 0; i < nMist; i++) {
      const a = r() < 0.6 ? dir + (r() - 0.5) * 2.4 : r() * TAU;
      mist.push({ a, d: 1.3 + r() * 2.3, s: 0.006 + r() * 0.018 });
    }

    // drips run down from the lower edge
    const drips: { x: number; y: number; w: number; len: number; delay: number; dur: number }[] = [];
    const nDrips = Math.floor(r() * 2.6);
    for (let i = 0; i < nDrips; i++) {
      const a = Math.PI / 2 + (r() - 0.5) * 1.3;
      const idx = Math.round(((a % TAU) + TAU) % TAU / TAU * N) % N;
      const sx = pts[idx * 2] * 0.92, sy = pts[idx * 2 + 1] * 0.92;
      drips.push({ x: sx, y: sy, w: 0.03 + r() * 0.045, len: 0.5 + r() * 1.5, delay: 0.3 + r() * 0.5, dur: 1.8 + r() * 2.6 });
    }
    return { pts, inner, drops, mist, drips, N };
  }

  function blobPath(ctx: CanvasRenderingContext2D, pts: Float32Array, N: number, cx: number, cy: number, R: number, sc: number) {
    const k = R * sc;
    const x0 = pts[(N - 1) * 2] * k, y0 = pts[(N - 1) * 2 + 1] * k;
    let x1 = pts[0] * k, y1 = pts[1] * k;
    ctx.moveTo(cx + (x0 + x1) / 2, cy + (y0 + y1) / 2);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const x2 = pts[j * 2] * k, y2 = pts[j * 2 + 1] * k;
      ctx.quadraticCurveTo(cx + x1, cy + y1, cx + (x1 + x2) / 2, cy + (y1 + y2) / 2);
      x1 = x2; y1 = y2;
    }
    ctx.closePath();
  }

  /* Draws a splat t seconds after impact. Returns true when fully settled. */
  export function drawSplat(ctx: CanvasRenderingContext2D, sp: Splat, t: number, W: number, H: number, unit: number) {
    const g = sp.shape;
    const cx = sp.fx * W, cy = sp.fy * H, R = sp.fr * unit;
    const pb = easeOutExpo(clamp01(t / 0.24));
    const scale = 0.3 + 0.7 * pb;
    ctx.save();
    ctx.globalAlpha = sp.alpha;
    ctx.fillStyle = sp.color;

    // body
    ctx.beginPath();
    blobPath(ctx, g.pts, g.N, cx, cy, R, scale);
    ctx.fill();
    // faint pooled pigment toward the centre, like ink soaking into paper
    ctx.fillStyle = sp.inner;
    ctx.globalAlpha = sp.alpha * 0.18;
    ctx.beginPath();
    blobPath(ctx, g.inner, g.N, cx, cy, R, scale * 0.9);
    ctx.fill();
    ctx.globalAlpha = sp.alpha;
    ctx.fillStyle = sp.color;

    // drops travel out from the impact
    const pd = easeOutCubic(clamp01((t - 0.01) / 0.42));
    if (pd > 0) {
      ctx.beginPath();
      for (const d of g.drops) {
        const dist = (0.55 + (d.d - 0.55) * pd) * R;
        const x = cx + Math.cos(d.a) * dist, y = cy + Math.sin(d.a) * dist;
        const s = d.s * R * Math.min(1, pd * 1.6);
        ctx.moveTo(x + s * d.e, y);
        ctx.ellipse(x, y, s * d.e, s, d.a, 0, TAU);
      }
      ctx.fill();
      ctx.beginPath();
      for (const m of g.mist) {
        const dist = (0.7 + (m.d - 0.7) * pd) * R;
        const x = cx + Math.cos(m.a) * dist, y = cy + Math.sin(m.a) * dist;
        const s = Math.max(0.6, m.s * R);
        ctx.moveTo(x + s, y);
        ctx.arc(x, y, s, 0, TAU);
      }
      ctx.fill();
    }

    // drips
    let dripsDone = true;
    for (const d of g.drips) {
      const p = clamp01((t - d.delay) / d.dur);
      if (p < 1) dripsDone = false;
      if (p <= 0) continue;
      const L = easeOutQuad(p) * d.len * R;
      const w = d.w * R;
      const x = cx + d.x * R, y = cy + d.y * R;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x - w / 2 * 0.8, y + L);
      ctx.arc(x, y + L, w * 0.62, Math.PI, 0, true);
      ctx.lineTo(x + w / 2, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return pb >= 1 && pd >= 1 && dripsDone;
  }

  /* A flat paintball leaving the viewer for the wall. No gloss: the depth
     comes from its shadow on the wall, which slides in and meets it on impact. */
  export function drawShot(ctx: CanvasRenderingContext2D, b: Ball, p: number) {
    const zEnd = b.r0 / b.r1;
    const z = 1 + (zEnd - 1) * p;
    const k = (1 / z - 1 / zEnd) / (1 - 1 / zEnd); // 1 at the viewer, 0 on the wall
    const x = b.tx + (b.sx - b.tx) * k, y = b.ty + (b.sy - b.ty) * k, r = b.r0 / z;
    ctx.save();
    ctx.fillStyle = `rgba(40,36,20,${(0.06 + 0.16 * (1 - k)).toFixed(3)})`;
    const sr = b.r1 * (1 + k * 2.2);
    ctx.beginPath();
    ctx.ellipse(b.tx + k * b.r0 * 0.7, b.ty + k * b.r0 * 1.1, sr, sr * 0.92, 0, 0, TAU);
    ctx.fill();
    ctx.translate(x, y);
    ctx.rotate(b.ang);
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.1, r * 0.94, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = b.lo;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(r * 0.12, r * 0.18, r * 0.95, r * 0.78, 0, 0, Math.PI);
    ctx.fill();
    ctx.restore();
  }

  /* Paint thrown out across the wall (in-plane): a tapered streak that
     stretches with speed and lands as a splat. */
  export function drawFling(ctx: CanvasRenderingContext2D, b: Ball, p: number) {
    const e = 1 - Math.pow(1 - p, 1.7);
    const x = b.sx + (b.tx - b.sx) * e, y = b.sy + (b.ty - b.sy) * e;
    const speed = 1.7 * Math.pow(1 - p, 0.7);
    const r = b.r1 * (0.55 + 0.45 * e);
    const len = r * (1 + speed * 5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(b.ang);
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(r * 0.95, 0);
    ctx.arc(0, 0, r, 0, Math.PI / 2);
    ctx.quadraticCurveTo(-len * 0.4, r * 0.45, -len, 0);
    ctx.quadraticCurveTo(-len * 0.4, -r * 0.45, 0, -r);
    ctx.arc(0, 0, r, -Math.PI / 2, 0);
    ctx.fill();
    ctx.restore();
  }

  
export const makeShape: (seed: number, dir: number) => Shape = makeShapeImpl;
