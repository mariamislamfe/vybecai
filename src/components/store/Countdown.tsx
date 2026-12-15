"use client";

import { useEffect, useState } from "react";

const UNITS = [
  ["Days", 86400],
  ["Hours", 3600],
  ["Min", 60],
  ["Sec", 1],
] as const;

function parts(ms: number) {
  let s = Math.max(0, Math.floor(ms / 1000));
  return UNITS.map(([label, size]) => {
    const v = Math.floor(s / size);
    s -= v * size;
    return { label, v };
  });
}

/**
 * Time left until the launch. The server sends the date; the numbers are filled in
 * on the client (the visitor's clock), with fixed-width digits so nothing shifts.
 * `compact` is the one-line version for the bar above the header.
 */
export default function Countdown({ to, label = "Launch", compact = false }: { to: string; label?: string; compact?: boolean }) {
  const target = Date.parse(to);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      if (n < target) t = setTimeout(tick, 1000 - (n % 1000) + 5);
    };
    tick();
    return () => clearTimeout(t);
  }, [target]);

  if (now !== null && now >= target) return null;
  const p = now === null ? null : parts(target - now);
  const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" }).format(target);

  if (compact) {
    return (
      <p className="flex items-center justify-center gap-3 text-[11px] font-semibold tracking-[0.18em] uppercase">
        <span>{label} in</span>
        <span dir="ltr" className="tabular-nums" aria-label={`${label}: ${when}`}>
          {p ? p.map((x) => `${String(x.v).padStart(2, "0")}${x.label[0].toLowerCase()}`).join(" ") : "-- -- -- --"}
        </span>
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3" role="timer" aria-label={`${label}: ${when} (Cairo time)`}>
      <p className="eyebrow flex flex-wrap items-center justify-center gap-x-2 text-[10px] text-muted">
        <span className="text-ink">{label}</span>
        <span aria-hidden="true" className="size-1 rounded-full bg-pink" />
        <span>{when}</span>
      </p>
      <ol dir="ltr" className="flex items-start gap-2 sm:gap-3" aria-hidden="true">
        {UNITS.map(([label], i) => (
          <li key={label} className="flex items-start gap-2 sm:gap-3">
            {i > 0 && <span className="font-display pt-1 text-[clamp(22px,5vw,34px)] leading-none text-pink">:</span>}
            <span className="flex w-[clamp(52px,14vw,76px)] flex-col items-center rounded-2xl border border-line bg-white/80 py-2.5 backdrop-blur-sm">
              <span className="font-display text-[clamp(26px,7vw,40px)] leading-none tabular-nums">
                {p ? String(p[i].v).padStart(2, "0") : "--"}
              </span>
              <span className="mt-1.5 text-[9px] font-semibold tracking-[0.2em] text-muted uppercase">{label}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
