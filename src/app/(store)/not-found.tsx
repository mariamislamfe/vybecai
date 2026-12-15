import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="wrap grid min-h-[70vh] place-items-center pt-[68px] text-center">
      <div>
        <p className="eyebrow text-muted">404</p>
        <h1 className="display mt-4 text-[clamp(34px,9vw,120px)]">Lost the vybe.</h1>
        <p className="mx-auto mt-4 max-w-sm text-sm text-muted">This page moved or never existed. The product may have sold out or been removed.</p>
        <Link href="/" className="btn btn-solid mt-8">Back to the shop</Link>
      </div>
    </div>
  );
}
