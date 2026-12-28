"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "~/lib/utils";

/** Lies clear in the sky, and gets the page's background once the sky is gone. */
export function LandingHeader({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [isInSky, setIsInSky] = useState(true);

  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    // The first pixels of the page. Past them, words would run under the header.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setIsInSky(entry.isIntersecting);
    });
    const top = header.previousElementSibling;
    if (top) observer.observe(top);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <span aria-hidden className="absolute top-0 h-6 w-px" />
      <header
        ref={ref}
        className={cn(
          "sticky top-0 z-50 transition-colors duration-200 [@media(scripting:none)]:static",
          !isInSky && "bg-background",
        )}
      >
        {children}
      </header>
    </>
  );
}
