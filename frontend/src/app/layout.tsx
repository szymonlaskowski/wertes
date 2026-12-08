import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { CartDrawerWithSuggestions } from "@/components/cart/cart-drawer-with-suggestions";
import { CartProvider } from "@/components/cart/cart-provider";
import { HelpWidget } from "@/components/help-widget";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { shopOpenGraph, siteUrl } from "@/lib/site-url";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Wertes", template: "%s | Wertes" },
  openGraph: shopOpenGraph,
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#111110",
};

const stylesWithoutJavaScript = `
  @layer base {
    [aria-busy="true"] { display: none !important; }
    body > div[hidden][id^="S:"] { display: contents !important; }
    body > div[hidden][id^="S:"]:not(:has(main)) {
      display: block !important;
      width: 100%;
      max-width: 1440px;
      margin-inline: auto;
      padding-inline: 16px;
    }
    @media (min-width: 768px) {
      body > div[hidden][id^="S:"]:not(:has(main)) { padding-inline: 40px; }
    }
  }
  [data-collapsible] { max-height: none !important; mask: none !important; }
  [data-collapsible-toggle] { display: none !important; }
  li:hover > [data-mega-panel],
  li:focus-within > [data-mega-panel] {
    visibility: visible;
    opacity: 1;
    pointer-events: auto;
    background: var(--color-surface);
  }
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" data-scroll-behavior="smooth" className={`${archivo.variable} h-full antialiased`}>
      <head>
        <noscript>
          <style>{stylesWithoutJavaScript}</style>
        </noscript>
      </head>
      <body className="min-h-full flex flex-col">
        <CartProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
          <CartDrawerWithSuggestions />
        </CartProvider>
        <HelpWidget />
      </body>
    </html>
  );
}
