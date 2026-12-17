import type { FaqItem } from "@/lib/settings";

/** Questions that open in place. Plain <details>, so it works before any script loads. */
export default function FaqList({ items, size = "md" }: { items: FaqItem[]; size?: "md" | "lg" }) {
  return (
    <ul className="border-t border-line">
      {items.map((x) => (
        <li key={x.q} className="border-b border-line">
          <details className="group">
            <summary
              className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 font-semibold [&::-webkit-details-marker]:hidden ${
                size === "lg" ? "text-lg" : "text-[15px]"
              }`}
              style={{ fontStretch: "108%" }}
            >
              {x.q}
              <span
                aria-hidden="true"
                className="relative grid size-8 shrink-0 place-items-center rounded-full border border-line transition-colors duration-300 group-open:border-ink group-open:bg-ink group-open:text-white"
              >
                <span className="absolute h-px w-3 bg-current" />
                <span className="absolute h-3 w-px bg-current transition-transform duration-300 group-open:scale-y-0" />
              </span>
            </summary>
            <p className={`max-w-2xl pe-12 pb-5 leading-relaxed whitespace-pre-line text-muted ${size === "lg" ? "text-base" : "text-sm"}`}>{x.a}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}
