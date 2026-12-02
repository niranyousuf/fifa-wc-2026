import { Inter, Playfair_Display, Poppins } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Providers } from "@/components/Providers";
import { ThemeToggleFloating } from "@/components/ThemeToggleFloating";
import { getSiteUrl } from "@/lib/siteUrl";
import "./globals.css";

const siteUrl = getSiteUrl();
const siteTitle = "Football Fiver — Top 5 Leagues, UEFA, News & WC 2026 Hub";
const siteDescription =
  "Follow Europe's Top 5 Leagues, Domestic Cups, UEFA Champions League, Europa League, Conference League, daily football news, and the FIFA World Cup 2026 archive.";

const displayFont = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
});

const bodyFont = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const poppinsFont = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
});

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: `%s | Football Fiver`,
  },
  description: siteDescription,
  keywords: [
    "Football Fiver",
    "Premier League",
    "LaLiga",
    "Serie A",
    "Bundesliga",
    "Ligue 1",
    "UEFA Champions League",
    "Europa League",
    "FA Cup",
    "Copa del Rey",
    "Football News",
    "FIFA World Cup 2026",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Football Fiver",
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "Football Fiver — Top 5 Leagues, UEFA, Daily News & WC 2026 Hub",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/opengraph-image.png"],
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Football Fiver",
  url: siteUrl,
  description: siteDescription,
  publisher: {
    "@type": "Organization",
    name: "Football Fiver",
    url: siteUrl,
    logo: `${siteUrl}/football-icon.png`,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${displayFont.variable} ${bodyFont.variable} ${poppinsFont.variable}`}
        suppressHydrationWarning
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <Providers>
          <Navbar />
          <main className="mx-auto min-h-[calc(100dvh-12rem)] w-full max-w-content px-4 py-6 sm:py-8">
            {children}
          </main>
          <footer className="border-t border-[hsl(var(--border))]">
            <div className="mx-auto flex max-w-content flex-col gap-2 px-4 py-3 text-xs text-[hsl(var(--muted-foreground))] sm:flex-row sm:items-center sm:justify-between">
              <span>© {new Date().getFullYear()} niranyousf</span>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <Link
                  href="/privacy"
                  className="font-medium text-[hsl(var(--foreground))] underline-offset-2 hover:text-[hsl(var(--accent))] hover:underline"
                >
                  Privacy Policy
                </Link>
                <span>
                  Developed by:{" "}
                  <a
                    href="https://niranyousuf.me"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[hsl(var(--foreground))] underline-offset-2 hover:text-[hsl(var(--accent))] hover:underline"
                  >
                    AHM Yousuf Niran
                  </a>
                </span>
              </div>
            </div>
          </footer>
          <ThemeToggleFloating />
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
