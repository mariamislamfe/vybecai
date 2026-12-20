import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { siteUrl } from "@/lib/site";
import "./globals.css";

/* Every page reads the database or the session; render on request. */
export const dynamic = "force-dynamic";

const archivo = localFont({
  src: "../fonts/archivo-var.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

const anton = localFont({
  src: "../fonts/anton.woff2",
  variable: "--font-anton",
  weight: "400",
  display: "block",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "VYBECAI — Your world, your vybe", template: "%s · VYBECAI" },
  description: "Egypt's local brands in one place. Perfumes, streetwear, gymwear and supplements — one bag, one checkout.",
  openGraph: { type: "website", siteName: "VYBECAI", locale: "en_EG" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/* On the first home visit of a session, hide the header before first paint; the hero intro reveals it. */
const introScript = `try{if(location.pathname==='/'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('is-intro')}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${anton.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <Script id="vy-intro" strategy="beforeInteractive">{introScript}</Script>
        {children}
      </body>
    </html>
  );
}
