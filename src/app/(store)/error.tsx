"use client";

import Link from "next/link";

export default function StoreError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="wrap grid min-h-[70vh] place-items-center pt-[68px] text-center">
      <div>
        <h1 className="display text-[clamp(32px,8vw,96px)]">Something slipped.</h1>
        <p className="mx-auto mt-4 max-w-sm text-sm text-muted">We couldn&apos;t load this page. Your bag is safe.</p>
        <div className="mt-8 flex justify-center gap-3">
          <button onClick={reset} className="btn btn-solid">Try again</button>
          <Link href="/" className="btn btn-ghost">Home</Link>
        </div>
      </div>
    </div>
  );
}
