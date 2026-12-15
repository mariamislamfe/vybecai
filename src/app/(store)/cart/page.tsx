import type { Metadata } from "next";
import BagView from "@/components/store/BagView";
import { getNavCategories } from "@/lib/catalog";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default async function CartPage() {
  return <BagView categories={await getNavCategories()} />;
}
