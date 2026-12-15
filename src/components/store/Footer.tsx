import Link from "next/link";
import Logo from "./Logo";

export default function Footer({ categories }: { categories: { slug: string; name: string }[] }) {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="wrap grid grid-cols-1 gap-12 py-16 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <Logo size={34} />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
            Egypt&apos;s local brands, together. Pick a category, choose your brands, and check out once — one bag for everything.
          </p>
        </div>
        <div>
          <p className="eyebrow mb-4 text-muted">Shop</p>
          <ul className="space-y-1">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/c/${c.slug}`} className="link-underline inline-flex min-h-11 items-center text-sm">{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4 text-muted">Help</p>
          <ul className="space-y-1 text-sm">
            <li><Link href="/account" className="link-underline inline-flex min-h-11 items-center">Your account</Link></li>
            <li><Link href="/cart" className="link-underline inline-flex min-h-11 items-center">Your bag</Link></li>
            <li className="py-1.5 text-muted">Cash on delivery across Egypt</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-muted">
          <span>© {new Date().getFullYear()} VYBECAI. All rights reserved.</span>
          <span dir="ltr">
            Made by{" "}
            <a href="https://www.instagram.com/websity.eg/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
              Websity
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
