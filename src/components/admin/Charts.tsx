import { egp } from "@/lib/format";

/* Single-series charts: one hue (ink), no legend, a tooltip on every mark, and a table view.
   Bars are thin with 4px rounded data-ends and a 2px gap between neighbours. */

export function DailyBars({ data, days, since }: { data: { day: string; gmv: number; n: number }[]; days: number; since: Date }) {
  const byDay = new Map(data.map((d) => [d.day, d]));
  // one bar per Cairo day, from the start of the period up to and including today
  const cairoDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" });
  const series: { day: string; gmv: number; n: number }[] = [];
  const today = cairoDay.format(new Date());
  for (let i = 0; i <= days + 1; i++) {
    const key = cairoDay.format(new Date(since.getTime() + i * 86400000));
    if (series.at(-1)?.day === key) continue;
    series.push(byDay.get(key) ?? { day: key, gmv: 0, n: 0 });
    if (key === today) break;
  }
  const max = Math.max(1, ...series.map((s) => s.gmv));
  const fmt = (k: string) => new Date(k + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const ticks = [0, Math.floor((series.length - 1) / 2), series.length - 1];

  return (
    <figure>
      <div className="relative h-48">
        {/* recessive gridlines */}
        {[0.5, 1].map((g) => (
          <div key={g} className="absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${g * 100}%` }}>
            <span className="absolute -top-2.5 end-0 bg-white ps-1 text-[10px] text-muted tabular-nums" dir="ltr">{egp(Math.round(max * g))}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex items-end gap-[2px] border-b border-ink/30 pe-16">
          {series.map((s) => (
            <div key={s.day} className="group relative flex h-full flex-1 items-end" tabIndex={0} aria-label={`${fmt(s.day)}: ${egp(s.gmv)}, ${s.n} orders`}>
              <div className="w-full rounded-t-[4px] bg-ink transition-colors group-hover:bg-pink-deep group-focus:bg-pink-deep" style={{ height: `${(s.gmv / max) * 100}%`, minHeight: s.gmv ? 2 : 0 }} />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-[11px] whitespace-nowrap text-white shadow-lg group-hover:block group-focus:block">
                <span className="text-white/60">{fmt(s.day)}</span> · <span dir="ltr">{egp(s.gmv)}</span> · {s.n} order{s.n === 1 ? "" : "s"}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex justify-between pe-16 text-[10px] text-muted">
        {ticks.map((t) => <span key={t}>{fmt(series[t].day)}</span>)}
      </div>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-muted">Show as table</summary>
        <table className="mt-2 w-full text-start">
          <thead><tr className="text-muted"><th className="py-1 text-start font-normal">Day</th><th className="text-end font-normal">Orders</th><th className="text-end font-normal">Sales</th></tr></thead>
          <tbody>
            {series.filter((s) => s.n).map((s) => (
              <tr key={s.day} className="border-t border-line"><td className="py-1">{fmt(s.day)}</td><td className="text-end">{s.n}</td><td className="text-end" dir="ltr">{egp(s.gmv)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/* Horizontal ranked bars with the value printed at the end (direct label, no legend). */
export function RankBars({ rows }: { rows: { key: string; label: string; value: number; sub?: string; tag?: string; dot?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              {r.dot && <span className="size-2 shrink-0 rounded-full" style={{ background: r.dot }} aria-hidden="true" />}
              <span className="truncate">{r.label}</span>
              {r.tag && <span className="eyebrow shrink-0 rounded-full bg-paper px-2 py-0.5 text-[9px]">{r.tag}</span>}
            </span>
            <span className="shrink-0 font-medium tabular-nums" dir="ltr">{egp(r.value)}</span>
          </div>
          <div className="h-2 rounded-full bg-paper" title={r.sub}>
            <div className="h-2 rounded-e-[4px] rounded-s-full bg-ink transition-colors group-hover:bg-pink-deep" style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value ? 4 : 0 }} />
          </div>
          {r.sub && <p className="mt-1 text-[11px] text-muted">{r.sub}</p>}
        </li>
      ))}
    </ul>
  );
}
