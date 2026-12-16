import Link from "next/link";
import type { ContactSettings } from "@/lib/settings";
import { FacebookIcon, InstagramIcon, MailIcon, PhoneIcon, TiktokIcon, WhatsappIcon } from "./Icons";
import Logo from "./Logo";

const digits = (s: string) => s.replace(/\D/g, "");
/** tel: keeps a leading +; wa.me wants the international number, so a local 01… becomes 201…. */
const telHref = (p: string) => `tel:${p.trim().startsWith("+") ? "+" : ""}${digits(p)}`;
const waHref = (p: string) => {
  const d = digits(p);
  return `https://wa.me/${d.startsWith("0") ? `2${d}` : d}`;
};

export default function Footer({ categories, contact }: { categories: { slug: string; name: string }[]; contact: ContactSettings }) {
  const socials = [
    { href: contact.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: contact.tiktok, label: "TikTok", Icon: TiktokIcon },
    { href: contact.facebook, label: "Facebook", Icon: FacebookIcon },
  ].filter((s) => s.href);
  const hasContact = contact.phones.length > 0 || !!contact.whatsapp || !!contact.email || socials.length > 0;
  return (
    <footer className="mt-24 border-t border-line">
      <div className={`wrap grid grid-cols-1 gap-12 py-16 ${hasContact ? "sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,1.1fr)]" : "md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]"}`}>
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
        {hasContact && (
          <div>
            <p className="eyebrow mb-4 text-muted">Contact</p>
            <ul className="space-y-1 text-sm">
              {contact.phones.map((p) => (
                <li key={p}>
                  <a href={telHref(p)} className="link-underline inline-flex min-h-11 items-center gap-2.5">
                    <PhoneIcon className="size-4 text-muted" /> <span dir="ltr">{p}</span>
                  </a>
                </li>
              ))}
              {contact.whatsapp && (
                <li>
                  <a href={waHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="link-underline inline-flex min-h-11 items-center gap-2.5">
                    <WhatsappIcon className="size-4 text-muted" /> <span>WhatsApp <span dir="ltr" className="text-muted">{contact.whatsapp}</span></span>
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`} className="link-underline inline-flex min-h-11 items-center gap-2.5 break-all">
                    <MailIcon className="size-4 shrink-0 text-muted" /> <span dir="ltr">{contact.email}</span>
                  </a>
                </li>
              )}
            </ul>
            {socials.length > 0 && (
              <ul className="mt-4 flex gap-2" aria-label="VYBECAI on social media">
                {socials.map(({ href, label, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`VYBECAI on ${label}`}
                      className="grid size-11 place-items-center rounded-full border border-line transition-colors hover:border-ink hover:bg-ink hover:text-white"
                    >
                      <Icon className="size-[18px]" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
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
