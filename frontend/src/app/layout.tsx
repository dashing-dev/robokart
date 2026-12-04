import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "@/styles/globals.css";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { FixtureBanner } from "@/components/states/FixtureBanner";
import { organization } from "@/content/organization";
import { SITE_URL } from "@/lib/config/env";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

const description =
  "Robokart Innovation Academy in Imadol, Lalitpur, Nepal: practical robotics, electronics, drones and AI education, a components shop, engineering and R&D, events and a community hub.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${organization.name} | Robotics, Drones, Aviation, AI, STEM`,
    template: `%s | ${organization.name}`,
  },
  description,
  applicationName: organization.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: organization.name,
    title: organization.name,
    description,
    url: "/",
    images: [
      {
        url: "/brand/robokart-logo-full.jpg",
        width: 1200,
        height: 440,
        alt: "Robokart Innovation Academy",
      },
    ],
  },
  twitter: { card: "summary_large_image", title: organization.name, description },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${plexSans.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-navy-900 focus:px-4 focus:py-3 focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <FixtureBanner />
        <Header />
        <main id="main-content" data-inert-when-nav-open tabIndex={-1} className="outline-none">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
