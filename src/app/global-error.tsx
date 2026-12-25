"use client";

import "~/styles/globals.css";

import { Figtree } from "next/font/google";
import Link from "next/link";
import { Button } from "~/components/ui/button";

const sans = Figtree({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className={sans.variable}>
      <body className="bg-background text-foreground flex min-h-dvh items-center px-5 font-sans antialiased">
        <main className="mx-auto w-full max-w-sm">
          <h1 className="text-2xl">Something went wrong</h1>
          <p className="text-muted-foreground mt-3 leading-relaxed">
            The page couldn&apos;t be loaded. Try again, or go back to the start
            page.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button className="h-11 px-5" onClick={reset}>
              Try again
            </Button>
            <Button asChild variant="ghost" className="h-11 px-5">
              <Link href="/">Start page</Link>
            </Button>
          </div>
          {error.digest && (
            <p className="text-muted-foreground mt-8 text-sm break-all">
              Reference: {error.digest}
            </p>
          )}
        </main>
      </body>
    </html>
  );
}
