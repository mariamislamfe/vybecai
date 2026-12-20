"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import { useCart } from "./CartProvider";
import { ArrowIcon, BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "./Icons";
import { useWishlist } from "./wishlist";
import type { NavCategory } from "@/lib/catalog";

/* written out in full so the stylesheet keeps every class */
const BP = {
  lg: { hide: "lg:hidden", flex: "lg:flex", block: "lg:block" },
  xl: { hide: "xl:hidden", flex: "xl:flex", block: "xl:block" },
  xxl: { hide: "2xl:hidden", flex: "2xl:flex", block: "2xl:block" },
};

export default function Header({ categories, signedIn }: { categories: NavCategory[]; signedIn: boolean }) {
  const wished = useWishlist().length;
  // the full menu needs room: with many categories it waits for a wider screen and uses ☰ until then
  const bp = categories.length <= 4 ? BP.lg : categories.length <= 7 ? BP.xl : BP.xxl;
  const pathname = usePathname();
  const router = useRouter();
  const { count, ready, setOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  // desktop: the category whose brands are showing; mobile: the expanded category
  const [peek, setPeek] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const peekTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const openPeek = (slug: string, delay = 90) => {
    clearTimeout(peekTimer.current);
    peekTimer.current = setTimeout(() => setPeek(slug), delay);
  };
  const closePeek = (delay = 160) => {
    clearTimeout(peekTimer.current);
    peekTimer.current = setTimeout(() => setPeek(null), delay);
  };
  useEffect(() => () => clearTimeout(peekTimer.current), []);
  useEffect(() => {
    if (!peek) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPeek(null);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [peek]);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  // close panels on navigation
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset UI when the route changes
    setMenu(false);
    setSearch(false);
    setPeek(null);
  }, [pathname]);
  useEffect(() => {
    if (search) searchRef.current?.focus();
  }, [search]);
  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu]);

  const onHome = pathname === "/";
  const solid = scrolled || !onHome || menu || search || !!peek;
  const peeked = categories.find((c) => c.slug === peek);

  return (
    <header
      onMouseLeave={() => closePeek()}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPeek(null);
      }}
      className={`site-header fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,transform,opacity] duration-500 ${
        solid ? "bg-white/90 shadow-[0_1px_0_var(--color-line)] backdrop-blur-md" : "bg-transparent"
      }`}
    >
      <div className="wrap flex h-[68px] items-center justify-between gap-4">
        <div className={`flex items-center gap-2 ${bp.hide}`}>
          <button className="grid size-11 place-items-center rounded-full hover:bg-ink/5" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
            {menu ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>

        <Link href="/" aria-label="VYBECAI home" className="flex min-h-11 items-center">
          <Logo size={24} />
        </Link>

        <nav aria-label="Categories" className={`hidden flex-1 justify-center gap-7 2xl:gap-9 ${bp.flex}`}>
          {categories.map((c) => {
            const active = pathname.startsWith(`/c/${c.slug}`);
            const lit = active || peek === c.slug;
            return (
              <Link
                key={c.slug}
                href={`/c/${c.slug}`}
                onMouseEnter={() => openPeek(c.slug, peek ? 0 : 90)}
                onFocus={() => openPeek(c.slug, 0)}
                aria-describedby={peek === c.slug ? "nav-peek" : undefined}
                className={`eyebrow relative py-3 transition-colors hover:text-ink ${lit ? "text-ink" : "text-ink/70"}`}
              >
                {c.name}
                <span className={`absolute inset-x-0 bottom-1.5 h-px origin-left bg-pink-deep transition-transform duration-500 ${lit ? "scale-x-100" : "scale-x-0"}`} />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          <button className="grid size-11 place-items-center rounded-full hover:bg-ink/5" aria-label="Search" aria-expanded={search} onClick={() => setSearch((v) => !v)}>
            <SearchIcon />
          </button>
          <Link href="/account" className="hidden size-11 place-items-center rounded-full hover:bg-ink/5 sm:grid" aria-label={signedIn ? "Your account" : "Sign in (optional)"}>
            <UserIcon />
          </Link>
          <Link href="/wishlist" className="relative grid size-11 place-items-center rounded-full hover:bg-ink/5" aria-label={`Wishlist, ${wished} saved`}>
            <HeartIcon />
            {wished > 0 && (
              <span className="absolute end-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[10px] leading-[18px] font-bold text-white">{wished}</span>
            )}
          </Link>
          <button className="relative grid size-11 place-items-center rounded-full hover:bg-ink/5" aria-label={`Bag, ${count} item${count === 1 ? "" : "s"}`} onClick={() => setOpen(true)}>
            <BagIcon />
            {ready && count > 0 && (
              <span className="absolute end-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-pink px-1 text-[10px] leading-[18px] font-bold text-ink">{count}</span>
            )}
          </button>
        </div>
      </div>

      {/* desktop: the brands inside the category under the pointer */}
      <div
        id="nav-peek"
        onMouseEnter={() => clearTimeout(peekTimer.current)}
        className={`absolute inset-x-0 top-full hidden overflow-hidden border-t border-line bg-white shadow-[0_30px_60px_-40px_rgb(36_34_15/.35)] transition-[opacity,translate,visibility] duration-300 ease-[var(--ease-out-expo)] ${bp.block} ${
          peeked ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
        }`}
      >
        {peeked && (
          <div key={peeked.slug} className="wrap grid grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)] gap-12 py-10 animate-[peek-in_.45s_var(--ease-out-expo)]">
            <div>
              <p className="eyebrow text-muted">{peeked.brands.length} brand{peeked.brands.length === 1 ? "" : "s"}</p>
              <p className="display mt-3 text-[clamp(36px,3.6vw,56px)] leading-none">{peeked.name}</p>
              <Link href={`/c/${peeked.slug}`} className="mt-6 inline-flex min-h-11 items-center gap-3 border-b border-ink text-xs font-semibold tracking-[0.16em] uppercase">
                All {peeked.name.toLowerCase()} brands <ArrowIcon className="size-4" />
              </Link>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4 self-start">
              {peeked.brands.map((b) => (
                <li key={b.slug} className="rounded-2xl border border-line p-3 transition-colors duration-300 hover:border-ink/30">
                  <Link href={`/b/${b.slug}?c=${peeked.slug}`} className="group flex items-center gap-4">
                    <span className="relative grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-paper">
                      {b.logo && <Image src={b.logo} alt="" fill sizes="80px" className="object-contain p-2" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold" style={{ fontStretch: "112%" }}>{b.name}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                        <span className="size-2 rounded-full" style={{ background: b.accent }} aria-hidden="true" /> Shop the brand
                      </span>
                    </span>
                    <ArrowIcon className="size-4 shrink-0 transition-transform duration-500 group-hover:translate-x-1" />
                  </Link>
                  {b.sections.length > 1 && (
                    <ul className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
                      {b.sections.map((s) => (
                        <li key={s.slug}>
                          <Link href={`/b/${b.slug}?c=${peeked.slug}&s=${s.slug}`} className="inline-flex min-h-9 items-center rounded-full bg-paper px-3.5 text-xs font-medium hover:bg-ink hover:text-white">
                            {s.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {search && (
        <form
          role="search"
          className="wrap pb-4"
          onSubmit={(e) => {
            e.preventDefault();
            const q = new FormData(e.currentTarget).get("q")?.toString().trim();
            if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
          }}
        >
          <label className="sr-only" htmlFor="site-search">Search products and brands</label>
          <input ref={searchRef} id="site-search" name="q" type="search" maxLength={80} placeholder="Search hoodies, oud, whey, a brand…" className="field rounded-full px-5" autoComplete="off" />
        </form>
      )}

      {menu && (
        <nav aria-label="Menu" className={`h-[calc(100dvh-68px)] overflow-y-auto border-t border-line bg-white ${bp.hide}`}>
          <ul className="wrap py-6">
            {categories.map((c) => {
              const open = expanded === c.slug;
              return (
                <li key={c.slug} className="border-b border-line">
                  <div className="flex items-center justify-between gap-3">
                    <Link href={`/c/${c.slug}`} className="flex min-h-16 flex-1 items-center py-3">
                      <span className="display text-[clamp(26px,8vw,34px)]">{c.name}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setExpanded(open ? null : c.slug)}
                      aria-expanded={open}
                      aria-controls={`m-${c.slug}`}
                      className="flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-semibold text-muted"
                    >
                      {c.brands.length} brand{c.brands.length === 1 ? "" : "s"}
                      <span className={`grid size-7 place-items-center rounded-full border border-line text-ink transition-transform duration-300 ${open ? "rotate-45" : ""}`} aria-hidden="true">+</span>
                    </button>
                  </div>
                  <div id={`m-${c.slug}`} className={`grid transition-[grid-template-rows] duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <ul className="overflow-hidden" inert={!open}>
                      {c.brands.map((b) => (
                        <li key={b.slug}>
                          <Link href={`/b/${b.slug}?c=${c.slug}`} className="flex min-h-14 items-center gap-3 py-2">
                            <span className="relative grid h-11 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-paper">
                              {b.logo && <Image src={b.logo} alt="" fill sizes="64px" className="object-contain p-1.5" />}
                            </span>
                            <span className="flex-1 font-medium">{b.name}</span>
                            <ArrowIcon className="size-4 text-muted" />
                          </Link>
                          {b.sections.length > 1 && (
                            <ul className="flex flex-wrap gap-2 ps-[76px] pb-2">
                              {b.sections.map((x) => (
                                <li key={x.slug}>
                                  <Link href={`/b/${b.slug}?c=${c.slug}&s=${x.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-paper px-4 text-sm">{x.name}</Link>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                      <li className="pb-3" />
                    </ul>
                  </div>
                </li>
              );
            })}
            <li className="flex flex-wrap gap-x-8 pt-6">
              <Link href="/account" className="eyebrow inline-flex min-h-11 items-center gap-2">
                <UserIcon /> {signedIn ? "Your account" : "Sign in · optional"}
              </Link>
              <Link href="/wishlist" className="eyebrow inline-flex min-h-11 items-center gap-2">
                <HeartIcon /> Wishlist{wished > 0 ? ` (${wished})` : ""}
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
