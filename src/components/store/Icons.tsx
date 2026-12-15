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
