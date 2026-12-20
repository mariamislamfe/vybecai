type P = { className?: string };
const base = "fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round]";

export const SearchIcon = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
);
export const BagIcon = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
);
export const UserIcon = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
);
export const HeartIcon = ({ className = "size-5", filled = false }: P & { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${filled ? base.replace("fill-none", "fill-current") : base} ${className}`} strokeWidth={1.6}><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" /></svg>
);
export const MenuIcon = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
export const CloseIcon = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const ArrowIcon = ({ className = "size-4" }: P) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className} rtl:-scale-x-100`} strokeWidth={1.6}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const BackIcon = ({ className = "size-4" }: P) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className} rtl:-scale-x-100`} strokeWidth={1.6}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
export const Spark = ({ className = "size-3" }: P) => (
  <svg viewBox="0 0 100 100" aria-hidden="true" className={`fill-current ${className}`}><path d="M50 0C53 35 65 47 100 50C65 53 53 65 50 100C47 65 35 53 0 50C35 47 47 35 50 0Z" /></svg>
);

/* Social and contact marks for the footer: simple outline glyphs drawn to match the other icons. */
export const InstagramIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" /></svg>
);
export const TiktokIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><path d="M14 3.5v11.2a3.8 3.8 0 1 1-3.8-3.8" /><path d="M14 3.5c.4 2.6 2.3 4.4 5 4.6" /></svg>
);
export const FacebookIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><path d="M14.5 21v-7.5h2.7l.4-3.2h-3.1V8.4c0-.9.3-1.6 1.6-1.6h1.7V4a21 21 0 0 0-2.5-.1c-2.5 0-4.1 1.5-4.1 4.2v2.3H8.4v3.2h2.8V21" /></svg>
);
export const WhatsappIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><path d="M4 20l1.2-4.1A8 8 0 1 1 8.3 19L4 20Z" /><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 1a4.5 4.5 0 0 1-2.4-2.4l1-1-1-2L9 8.5Z" /></svg>
);
export const PhoneIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z" /></svg>
);
export const MailIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${base} ${className}`} strokeWidth={1.6}><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></svg>
);
