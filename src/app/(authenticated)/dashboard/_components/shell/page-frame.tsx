"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "~/lib/utils";
import { BackButton } from "./back-button";
import { ClosePaneButton } from "./close-pane-button";

interface PageFrameProps {
  title: string;
  description?: string;
  /** At the end of the bar, so it stays in reach while scrolling. */
  action?: React.ReactNode;
  className?: string;
  /** Replaces the large title, for Info. `title` still names the page. */
  heading?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Bar, title and scroll area of every screen except the thread. It is a size
 * container: the same page is 400px wide beside the thread and up to 1023px
 * without it, so its content asks for its own width, not the window's.
 */
export function PageFrame({
  title,
  description,
  action,
  className,
  heading,
  children,
}: PageFrameProps) {
  const titleRef = useRef<HTMLDivElement>(null);
  const [isTitleGone, setIsTitleGone] = useState(false);

  // The bar takes over the title once the large one has scrolled away
  useEffect(() => {
    const element = titleRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setIsTitleGone(!entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="pt-safe flex h-full flex-col">
      <div
        className={cn(
          "flex h-13 shrink-0 items-center gap-1 border-b px-1 transition-colors",
          isTitleGone ? "border-border" : "border-transparent",
        )}
      >
        <BackButton />
        <p
          aria-hidden
          className={cn(
            "text-name min-w-0 flex-1 truncate transition-opacity duration-150 lg:first-of-type:pl-3",
            isTitleGone ? "opacity-100" : "opacity-0",
          )}
        >
          {title}
        </p>
        {action}
        <ClosePaneButton />
      </div>
      <div
        data-page-scroller
        className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div
          className={cn(
            "mx-auto w-full max-w-2xl px-4 pt-1 pb-[calc(2.5rem+env(safe-area-inset-bottom))] @xl:px-6",
            className,
          )}
        >
          <header className="mb-6">
            <div ref={titleRef}>
              {heading ?? <h1 className="text-page-title">{title}</h1>}
            </div>
            {description && (
              <p className="text-muted-foreground text-row mt-1.5 max-w-prose">
                {description}
              </p>
            )}
          </header>
          {children}
        </div>
      </div>
    </div>
  );
}
