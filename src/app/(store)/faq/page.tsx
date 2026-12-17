import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FaqList from "@/components/store/FaqList";
import { MailIcon, Spark, WhatsappIcon } from "@/components/store/Icons";
import { getFaq, getSetting } from "@/lib/settings";

export const metadata: Metadata = { title: "FAQ", description: "Ordering, paying and delivery on VYBECAI, answered." };

const waHref = (p: string) => {
  const d = p.replace(/\D/g, "");
  return `https://wa.me/${d.startsWith("0") ? `2${d}` : d}`;
};

export default async function FaqPage() {
  const [faq, contact] = await Promise.all([getFaq(), getSetting("contact")]);
  if (!faq.length) notFound();

  return (
    <div className="wrap grid grid-cols-1 gap-12 pt-[110px] md:pt-[140px] lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-20">
      <header className="lg:sticky lg:top-28 lg:self-start">
        <p className="eyebrow flex items-center gap-2 text-muted"><Spark className="size-2.5 text-pink-deep" /> Help</p>
        <h1 className="display mt-4 text-[clamp(40px,6vw,84px)] [overflow-wrap:normal]">Questions,<br />answered.</h1>
        <p className="mt-6 max-w-sm leading-relaxed text-muted">Ordering, paying and delivery on VYBECAI.</p>
        {(contact.whatsapp || contact.email) && (
          <div className="mt-8 max-w-sm rounded-3xl border border-line p-6">
            <p className="font-semibold">Didn&apos;t find your answer?</p>
            <p className="mt-1 text-sm text-muted">Talk to us and we&apos;ll help.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {contact.whatsapp && (
                <a href={waHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn btn-solid gap-2">
                  <WhatsappIcon className="size-4" /> WhatsApp
                </a>
              )}
              {contact.email && (
                <a href={`mailto:${contact.email}`} className="btn btn-ghost gap-2"><MailIcon className="size-4" /> Email</a>
              )}
            </div>
          </div>
        )}
      </header>
      <FaqList items={faq} size="lg" />
    </div>
  );
}
