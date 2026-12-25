import type { Metadata, Viewport } from "next";
import { Inter, Libre_Baskerville, Source_Serif_4 } from "next/font/google";
import type { ReactNode } from "react";
import { SideNav } from "@/components/nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { listCategories } from "@/data/articles";
import { configured } from "@/data/client";
import { absoluteUrl, href, site } from "@/lib/site";
import "./globals.css";

const baskerville = Libre_Baskerville({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-baskerville", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sourceSerif = Source_Serif_4({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-source-serif", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(absoluteUrl("/")),
  title: { default: `${site.name}: the open knowledge library for AI`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, type: "website" },
  icons: { icon: href("/icon.svg") },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const categories = configured ? await listCategories() : [];
  return (
    <html lang="en" className={`${baskerville.variable} ${inter.variable} ${sourceSerif.variable}`}>
      <body>
        <a href="#main" className="absolute left-2 -translate-y-20 bg-white px-4 py-2 focus:z-30 focus:translate-y-2">Skip to content</a>
        <div className="mx-auto max-w-[96.75rem] px-4 sm:px-5">
          <SiteHeader categories={categories} />
          <div className="lg:grid lg:grid-cols-[16.75rem_minmax(0,1fr)] lg:pt-9">
            <aside className="no-print hidden border-r border-line pr-7 lg:block"><SideNav categories={categories} /></aside>
            <main id="main" className="min-w-0 pt-7 lg:pt-0 lg:pl-9 xl:pl-[2.9rem]">{children}</main>
          </div>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
