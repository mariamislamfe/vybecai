import Link from "next/link";

export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight" style={{ fontStretch: "112%" }}>{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ title, children, className = "", action }: { title?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-5 sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-5 flex items-center justify-between gap-3">
          {title && <h2 className="eyebrow text-muted">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="eyebrow text-[10px] text-muted">{label}</p>
      <p className="mt-3 text-2xl font-semibold tabular-nums sm:text-3xl" dir="ltr" style={{ fontStretch: "105%" }}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-warn/15 text-warn",
  CONFIRMED: "bg-ink/10 text-ink",
  SHIPPED: "bg-pink/20 text-pink-deep",
  DELIVERED: "bg-ok/15 text-ok",
  CANCELLED: "bg-bad/10 text-bad",
};
const STATUS_ICON: Record<string, string> = { PENDING: "◷", CONFIRMED: "✓", SHIPPED: "➜", DELIVERED: "✔", CANCELLED: "✕" };

/* Status is never colour alone: icon + label. */
export function StatusPill({ status, label }: { status: string; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${STATUS_STYLE[status] ?? ""}`}>
      <span aria-hidden="true">{STATUS_ICON[status]}</span>
      {label}
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">{children}</p>;
}

export function TabLinks({ items, current }: { items: { href: string; label: string; key: string }[]; current: string }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-white p-1">
      {items.map((i) => (
        <Link key={i.key} href={i.href} aria-current={i.key === current ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 text-xs font-medium ${i.key === current ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
          {i.label}
        </Link>
      ))}
    </div>
  );
}
