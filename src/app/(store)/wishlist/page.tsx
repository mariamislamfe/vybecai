import type { Metadata } from "next";
import WishlistView from "@/components/store/WishlistView";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <div className="wrap pt-[100px] md:pt-[120px]">
      <h1 className="display text-[clamp(34px,9vw,96px)]">Wishlist</h1>
      <p className="mt-2 text-sm text-muted">Saved on this device. No account needed.</p>
      <WishlistView />
    </div>
  );
}
