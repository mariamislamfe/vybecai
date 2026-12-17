import { CartProvider } from "@/components/store/CartProvider";
import CartDrawer from "@/components/store/CartDrawer";
import Footer from "@/components/store/Footer";
import Header from "@/components/store/Header";
import Pixels from "@/components/store/Pixels";
import { getCustomer } from "@/lib/auth";
import { getNavCategories } from "@/lib/catalog";
import { getFaq, getSetting } from "@/lib/settings";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const [categories, customer, pixels, contact, faq] = await Promise.all([getNavCategories(), getCustomer(), getSetting("pixels"), getSetting("contact"), getFaq()]);
  return (
    <CartProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <Header categories={categories} signedIn={!!customer} />
      <main id="main">{children}</main>
      <Footer categories={categories} contact={contact} faq={faq} />
      <CartDrawer categories={categories} />
      <Pixels meta={pixels.meta} tiktok={pixels.tiktok} />
    </CartProvider>
  );
}
