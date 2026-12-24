import "~/styles/globals.css";

import { type Metadata, type Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { TRPCReactProvider } from "~/clients/trpc";
import { AccountPanelHost } from "~/components/account/account-panel-host";
import { AppToaster } from "~/components/core/app-toaster";
import { ThemeColor } from "~/components/core/theme-color";
import { ThemeProvider } from "~/components/core/theme-provider";

// Cache-buster: changes on every deploy so Telegram/social crawlers
// fetch a fresh OG image instead of serving a stale cached PNG.
const OG_CACHE = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "v4";

const sans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ethioclaw.com"),
  title: {
    default: "EthioClaw: an assistant you text",
    template: "%s · EthioClaw",
  },
  description:
    "Text it what you need. It works in the apps you already use and, by default, asks before it sends, changes or deletes anything.",
  keywords: ["AI agent", "automation", "OpenClaw", "Telegram", "OAuth", "sandboxed"],
  authors: [{ name: "EthioClaw" }],
  creator: "EthioClaw",
  publisher: "EthioClaw",
  robots: "index, follow",
  icons: [
    { rel: "icon", url: "/icon.svg", type: "image/svg+xml" },
    { rel: "apple-touch-icon", url: "/icon-192.png" },
  ],
  appleWebApp: { capable: true, title: "EthioClaw", statusBarStyle: "default" },
  openGraph: {
    title: "EthioClaw: an assistant you text",
    description:
      "Text it what you need. It works in the apps you already use and, by default, asks before it sends, changes or deletes anything.",
    url: "https://ethioclaw.com",
    siteName: "EthioClaw",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: `/api/og?cb=${OG_CACHE}`,
        width: 1200,
        height: 630,
        alt: "EthioClaw: an assistant you text",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EthioClaw: an assistant you text",
    description:
      "Text it what you need. It works in the apps you already use and, by default, asks before it sends, changes or deletes anything.",
    creator: "@ethioclaw",
    images: [
      `/api/og?cb=${OG_CACHE}`,
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0C0D0E" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="bg-background min-h-dvh font-sans antialiased">
        <ThemeProvider>
          <TRPCReactProvider>
            {children}
            <AccountPanelHost />
            <AppToaster />
            <ThemeColor />
            <div id="dialog-portal" />
          </TRPCReactProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
