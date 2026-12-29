"use client";

import "~/styles/globals.css";

import { Geist } from "next/font/google";
import Link from "next/link";
import { useLayoutEffect } from "react";
import { EthioClawLogo } from "~/app/_components/ethioclaw-logo";
import { Button } from "~/components/ui/button";

const sans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

/** This page has no ThemeProvider, so it reads what that one has stored. */
function isDark(): boolean {
  let theme: string | null = null;
  try {
    theme = localStorage.getItem("theme");
  } catch {
    // Storage is blocked, so the device decides
  }
  if (theme === "dark" || theme === "light") return theme === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useLayoutEffect(() => {
    const { classList, style } = document.documentElement;
    const isDarkNow = isDark();
    classList.toggle("dark", isDarkNow);
    style.colorScheme = isDarkNow ? "dark" : "light";
  }, []);

  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <body className="sky-page text-foreground flex min-h-dvh items-center px-5 font-sans antialiased">
        <main className="mx-auto w-full max-w-sm">
          <EthioClawLogo size={27} className="mb-6" />
          <h1 className="text-2xl">Something went wrong</h1>
          <p className="text-muted-foreground mt-3 leading-relaxed">
            The page couldn&apos;t be loaded. Try again, or go back to the start
            page.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button size="touch" onClick={reset}>
              Try again
            </Button>
            <Button asChild variant="ghost" size="touch">
              <Link href="/">Start page</Link>
            </Button>
          </div>
          {error.digest && (
            <p className="text-muted-foreground text-row mt-8 break-all">
              Reference: {error.digest}
            </p>
          )}
        </main>
      </body>
    </html>
  );
}
