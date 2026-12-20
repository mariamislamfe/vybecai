"use client";

import { HeartIcon } from "./Icons";
import { toggleWish, useWishlist } from "./wishlist";

/** The heart on a product: saves it to the wishlist in this browser, or takes it off. */
export default function WishButton({ id, name, variant = "card" }: { id: string; name: string; variant?: "card" | "page" }) {
  const saved = useWishlist().includes(id);
  const label = saved ? `Remove ${name} from your wishlist` : `Save ${name} to your wishlist`;
  if (variant === "page") {
    return (
      <button
        type="button"
        onClick={() => toggleWish(id)}
        aria-pressed={saved}
        aria-label={label}
        className={`grid size-12 shrink-0 place-items-center rounded-full border transition-colors ${saved ? "border-pink-deep text-pink-deep" : "border-line hover:border-ink"}`}
      >
        <HeartIcon filled={saved} />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => toggleWish(id)}
      aria-pressed={saved}
      aria-label={label}
      className="absolute end-2 top-2 z-10 grid size-11 place-items-center rounded-full"
    >
      <span className={`grid size-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition-colors ${saved ? "text-pink-deep" : "text-ink hover:text-pink-deep"}`}>
        <HeartIcon filled={saved} className="size-[18px]" />
      </span>
    </button>
  );
}
