import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="eyebrow text-muted">404</p>
        <h1 className="display mt-4 text-6xl">Page not found</h1>
        <Link href="/" className="btn btn-solid mt-8">Back to VYBECAI</Link>
      </div>
    </main>
  );
}
