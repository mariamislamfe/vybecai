/*
 * The zip sound, made in the browser (no audio file to download).
 * Tuned to sound like a fine metal zip on a leather bag: a smooth, soft purr of teeth that rises
 * and settles with the hand, warm rather than raspy, travelling left to right with the slider,
 * and a small bright "tink" as the pull comes to rest. Each sound is built once and reused,
 * so it is the same every time.
 * Browsers only allow sound after the visitor has clicked, tapped or pressed a key on the page,
 * so the audio is switched on at the first one of those. The visitor can turn it off; that choice is kept.
 */
let ctx: AudioContext | null = null;
let listening = false;
const buffers: { open?: AudioBuffer; close?: AudioBuffer } = {};
const KEY = "vybe.zipSound";
const EVENT = "vybe-zip-sound";
const OPEN_DUR = 0.6;
const CLOSE_DUR = 0.34;

export const zipSoundStore = {
  subscribe(cb: () => void) {
    window.addEventListener(EVENT, cb);
    window.addEventListener("storage", cb);
    return () => {
      window.removeEventListener(EVENT, cb);
      window.removeEventListener("storage", cb);
    };
  },
  get: () => localStorage.getItem(KEY) !== "0",
  server: () => true,
};

function unlock() {
  if (!zipSoundStore.get()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    /* no Web Audio: stay silent */
  }
}

export function setZipSound(on: boolean) {
  localStorage.setItem(KEY, on ? "1" : "0");
  window.dispatchEvent(new Event(EVENT));
  if (on) unlock();
}

/** Switch the audio on at the visitor's first click, tap or key press. */
export function listenForUnlock() {
  if (listening) return;
  listening = true;
  const types = ["pointerdown", "touchend", "click", "keydown"] as const;
  const once = () => {
    unlock();
    if (ctx?.state === "running") types.forEach((t) => window.removeEventListener(t, once, true));
  };
  types.forEach((t) => window.addEventListener(t, once, true));
}

/* a fixed seed, so the sound is identical on every play and every visit */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function build(c: AudioContext, open: boolean): AudioBuffer {
  const sr = c.sampleRate;
  const dur = open ? OPEN_DUR : CLOSE_DUR;
  const tail = open ? 0.14 : 0.05;
  const len = Math.ceil(sr * (dur + tail));
  const buf = c.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const r = rng(open ? 23 : 31);

  // the hand: eases in, glides, eases out
  const speed = (p: number) => Math.sin(Math.PI * Math.min(1, p * 0.92 + 0.04)) ** 0.8 * 0.8 + 0.2;
  const [slow, fast] = open ? [120, 300] : [150, 340];

  // the teeth: soft, rounded ticks, close together so they blur into a purr
  let t = 0.01;
  while (t < dur) {
    const v = speed(t / dur);
    const at = Math.floor(t * sr);
    const amp = (0.45 + v * 0.4) * (0.92 + r() * 0.16);
    const decay = sr * 0.0011;
    for (let k = 0; k < decay * 5 && at + k < len; k++) {
      d[at + k] += (r() * 2 - 1) * amp * Math.exp(-k / decay);
    }
    t += (1 / (slow + (fast - slow) * v)) * (0.96 + r() * 0.08);
  }
  // a light hush of the slider gliding over the tape
  for (let i = 0; i < Math.floor(dur * sr); i++) d[i] += (r() * 2 - 1) * 0.1 * speed(i / (dur * sr));

  // the pull coming to rest: a small, bright metal tink (softer on closing)
  const end = Math.floor(dur * sr);
  const tink = open ? 0.22 : 0.1;
  for (let k = 0; end + k < len; k++) {
    const s = k / sr;
    const env = Math.exp(-s / 0.07);
    d[end + k] += tink * env * (Math.sin(2 * Math.PI * 2780 * s) * 0.6 + Math.sin(2 * Math.PI * 4170 * s) * 0.3 + Math.sin(2 * Math.PI * 5560 * s) * 0.1);
  }

  // soft edges so it never starts or ends with a pop
  const edge = Math.floor(sr * 0.02);
  for (let i = 0; i < edge; i++) d[i] *= i / edge;
  for (let i = 0; i < edge; i++) d[len - 1 - i] *= i / edge;
  return buf;
}

/** Plays the zip, `delay` seconds from now: `open` is the full pull, a close is shorter and softer. */
export function playZip(open = true, delay = 0) {
  if (!zipSoundStore.get() || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  unlock();
  if (!ctx || ctx.state !== "running") return;
  const c = ctx;
  const key = open ? "open" : "close";
  const buf = (buffers[key] ??= build(c, open));
  const t0 = c.currentTime + delay;
  const dur = open ? OPEN_DUR : CLOSE_DUR;

  const src = c.createBufferSource();
  src.buffer = buf;
  // warm it: no rumble, a gentle body around 2 kHz, the hiss rolled off
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 380;
  const body = c.createBiquadFilter();
  body.type = "peaking";
  body.frequency.value = 2100;
  body.Q.value = 0.7;
  body.gain.value = 3;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 5600;
  lp.Q.value = 0.5;
  const g = c.createGain();
  g.gain.value = open ? 0.34 : 0.22;
  // it travels with the slider: left to right when opening, back again when closing
  const pan = c.createStereoPanner();
  pan.pan.setValueAtTime(open ? -0.35 : 0.35, t0);
  pan.pan.linearRampToValueAtTime(open ? 0.35 : -0.35, t0 + dur);
  src.connect(hp).connect(body).connect(lp).connect(g).connect(pan).connect(c.destination);
  src.start(t0);
}
