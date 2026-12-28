"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "~/lib/utils";

/**
 * The page melts away under it, without an edge. Over a sky that is all.
 * Elsewhere there is a little of the page's colour too, so the words can be read.
 * A section says with `data-bar` what it needs: "clear", or "dark" where it is
 * dark in both themes.
 */
export function LandingHeader({ children }: { children: ReactNode }) {
  const [bar, setBar] = useState("clear");

  useEffect(() => {
    let below: Element | null = null;
    // Only what lies at the top of the window counts
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) below = target;
          else if (below === target) below = null;
        }
        setBar(below?.getAttribute("data-bar") ?? "");
      },
      { rootMargin: "-4% 0px -95% 0px" },
    );
    for (const section of document.querySelectorAll("[data-bar]")) {
      observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <header
      className={cn(
        "text-foreground sticky top-0 z-50 [@media(scripting:none)]:static",
        bar === "dark" && "dark",
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-28"
      >
        <div className="top-blur [--blur:3px] [--from:60%] [--to:100%]" />
        <div className="top-blur [--blur:8px] [--from:45%] [--to:85%]" />
        <div className="top-blur [--blur:18px] [--from:30%] [--to:70%]" />
        <div
          className={cn(
            "from-background/80 via-background/65 absolute inset-0 bg-linear-to-b via-50% to-transparent transition-opacity duration-300",
            bar === "clear" && "opacity-0",
          )}
        />
      </div>
      <div className="relative">{children}</div>
    </header>
  );
}
