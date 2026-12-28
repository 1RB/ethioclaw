"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "~/lib/utils";

/**
 * The page melts away under it, without an edge. In the sky that is all. Past
 * it there is a little of the page's colour too, so the words can be read on
 * every section. Over a dark section the bar is dark as well.
 */
export function LandingHeader({ children }: { children: ReactNode }) {
  const [isInSky, setIsInSky] = useState(true);
  const [isOnDark, setIsOnDark] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("message");
    // Only what lies at the top of the window counts
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (target === hero) setIsInSky(isIntersecting);
          else setIsOnDark(isIntersecting);
        }
      },
      { rootMargin: "-4% 0px -95% 0px" },
    );
    if (hero) observer.observe(hero);
    const darkSection = document.querySelector("main > .dark");
    if (darkSection) observer.observe(darkSection);
    return () => observer.disconnect();
  }, []);

  return (
    <header
      className={cn(
        "text-foreground sticky top-0 z-50 [@media(scripting:none)]:static",
        isOnDark && "dark",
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
            isInSky && "opacity-0",
          )}
        />
      </div>
      <div className="relative">{children}</div>
    </header>
  );
}
