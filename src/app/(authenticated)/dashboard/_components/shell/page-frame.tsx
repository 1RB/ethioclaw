"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "~/lib/utils";
import { BackButton } from "./back-button";
import { CloseButton } from "./close-button";

interface PageFrameProps {
  title: string;
  description?: string;
  /** At the end of the bar, so it stays in reach while scrolling. */
  action?: React.ReactNode;
  /** Today or Settings itself. A page behind them has an arrow back to them. */
  isDoor?: boolean;
  /** Replaces the large title. `title` still names the page. */
  heading?: React.ReactNode;
  /** Stays below what scrolls. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Bar, title and scroll area of every screen except the thread. It lies on the
 * light without a card, as the thread does. It is a size container, since the
 * same page is a phone, a tablet or a column beside the thread.
 */
export function PageFrame({
  title,
  description,
  action,
  isDoor = false,
  heading,
  footer,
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
          "mx-auto flex h-13 w-full max-w-2xl shrink-0 items-center gap-1 px-1 lg:px-2.5 lg:pt-1.5",
          "lg:group-data-window/side:h-12.5 lg:group-data-window/side:max-w-none",
          isDoor && "lg:group-data-window/side:hidden",
        )}
      >
        {!isDoor && (
          <span className="lg:group-data-window/side:hidden">
            <BackButton />
          </span>
        )}
        <p
          aria-hidden
          className={cn(
            "text-name min-w-0 flex-1 truncate transition-opacity duration-150",
            isDoor && "pl-3",
            "lg:group-data-window/side:pl-6",
            isTitleGone ? "opacity-100" : "opacity-0",
          )}
        >
          {title}
        </p>
        {action}
        <CloseButton isDoor={isDoor} />
      </div>
      <div
        data-page-scroller
        className="pane-fade @container min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div
          className={cn(
            "mx-auto w-full max-w-2xl px-4 pt-2 pb-[calc(2.5rem+env(safe-area-inset-bottom))] lg:px-6",
            isDoor
              ? "lg:group-data-window/side:px-3 lg:group-data-window/side:pt-[3.625rem]"
              : "lg:group-data-window/side:max-w-none lg:group-data-window/side:px-9",
          )}
        >
          <header
            className={cn(
              "mb-7",
              isDoor &&
                "lg:group-data-window/side:mb-5 lg:group-data-window/side:px-2.5",
            )}
          >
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
      {footer}
    </div>
  );
}
