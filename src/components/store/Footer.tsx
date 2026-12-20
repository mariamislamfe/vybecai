import Link from "next/link";
import type { ContactSettings, FaqItem } from "@/lib/settings";
import FaqList from "./FaqList";
import { FacebookIcon, InstagramIcon, MailIcon, PhoneIcon, Spark, TiktokIcon, WhatsappIcon } from "./Icons";
import Logo from "./Logo";

const digits = (s: string) => s.replace(/\D/g, "");
/** tel: keeps a leading +; wa.me wants the international number, so a local 01… becomes 201…. */
const telHref = (p: string) => `tel:${p.trim().startsWith("+") ? "+" : ""}${digits(p)}`;
const waHref = (p: string) => {
  const d = digits(p);
  return `https://wa.me/${d.startsWith("0") ? `2${d}` : d}`;
};

const IN_FOOTER = 4;

/*
 * The footer, in three bands: the most asked questions, then the columns (the brand, shop,
 * help, contact), then the small print. Every contact detail and question comes from the dashboard;
 * anything left empty there is simply not shown.
 */
export default function Footer({ categories, contact, faq }: { categories: { slug: string; name: string }[]; contact: ContactSettings; faq: FaqItem[] }) {
  const socials = [
    { href: contact.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: contact.tiktok, label: "TikTok", Icon: TiktokIcon },
    { href: contact.facebook, label: "Facebook", Icon: FacebookIcon },
  ].filter((s) => s.href);
  const reach = contact.phones.length > 0 || !!contact.whatsapp || !!contact.email;
  const col = "eyebrow mb-5 text-ink";
  const link = "link-underline inline-flex min-h-11 items-center text-sm text-muted transition-colors hover:text-ink";

  return (
    <footer className="mt-28 bg-[#f6f5f2]">
      {/* the questions people ask most */}
      {faq.length > 0 && (
        <section className="wrap grid grid-cols-1 gap-10 border-b border-line py-16 md:py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20" aria-labelledby="footer-faq">
          <div>
            <p className="eyebrow flex items-center gap-2 text-muted"><Spark className="size-2.5 text-pink-deep" /> Help</p>
            <h2 id="footer-faq" className="display mt-4 text-[clamp(34px,4.4vw,60px)] [overflow-wrap:normal]">Questions,<br />answered.</h2>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
              Everything about ordering, paying and delivery.{reach ? " Still not sure? We’re a message away." : ""}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/faq" className="btn btn-solid">All questions</Link>
              {contact.whatsapp ? (
                <a href={waHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost gap-2">
                  <WhatsappIcon className="size-4" /> Message us
                </a>
              ) : contact.email ? (
                <a href={`mailto:${contact.email}`} className="btn btn-ghost gap-2"><MailIcon className="size-4" /> Email us</a>
              ) : null}
            </div>
          </div>
          <FaqList items={faq.slice(0, IN_FOOTER)} />
        </section>
      )}

      {/* the columns */}
      <div className={`wrap grid grid-cols-2 gap-x-8 gap-y-12 py-16 ${reach ? "lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]" : "lg:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,1fr))]"}`}>
        <div className="col-span-2 lg:col-span-1">
          <Logo size={34} />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
            Egypt&apos;s local brands, together in one place. Pick a category, choose your brands, check out once.
          </p>
          {socials.length > 0 && (
            <ul className="mt-6 flex gap-2" aria-label="VYBECAI on social media">
              {socials.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`VYBECAI on ${label}`}
                    className="grid size-11 place-items-center rounded-full border border-line bg-white transition-colors hover:border-ink hover:bg-ink hover:text-white"
                  >
                    <Icon className="size-[18px]" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Shop">
          <p className={col}>Shop</p>
          <ul>
            {categories.map((c) => (
              <li key={c.slug}><Link href={`/c/${c.slug}`} className={link}>{c.name}</Link></li>
            ))}
            <li><Link href="/search" className={link}>Search</Link></li>
          </ul>
        </nav>

        <nav aria-label="Help">
          <p className={col}>Help</p>
          <ul>
            {faq.length > 0 && <li><Link href="/faq" className={link}>FAQ</Link></li>}
            <li><Link href="/account" className={link}>Your account &amp; orders</Link></li>
            <li><Link href="/cart" className={link}>Your bag</Link></li>
          </ul>
        </nav>

        {reach && (
          <div className="col-span-2 sm:col-span-1">
            <p className={col}>Contact</p>
            <ul>
              {contact.phones.map((p) => (
                <li key={p}>
                  <a href={telHref(p)} className={`${link} gap-2.5`}>
                    <PhoneIcon className="size-4 shrink-0" /> <span dir="ltr">{p}</span>
                  </a>
                </li>
              ))}
              {contact.whatsapp && (
                <li>
                  <a href={waHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className={`${link} gap-2.5`}>
                    <WhatsappIcon className="size-4 shrink-0" /> WhatsApp
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`} className={`${link} gap-2.5 break-all`}>
                    <MailIcon className="size-4 shrink-0" /> <span dir="ltr">{contact.email}</span>
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      {/* the small print */}
      <div className="border-t border-line">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-6 text-xs text-muted">
          <span>© {new Date().getFullYear()} VYBECAI. All rights reserved.</span>
          <span className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-pink" aria-hidden="true" /> Cash on delivery across Egypt
            </span>
            <span dir="ltr">
              Made by{" "}
              <a href="https://www.instagram.com/websity.eg/" target="_blank" rel="noopener noreferrer" className="relative underline underline-offset-2 after:absolute after:-inset-x-2 after:-inset-y-4 after:content-[''] hover:text-ink">
                Websity
              </a>
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
}

