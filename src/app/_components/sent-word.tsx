import type { ReactNode } from "react";
import { cn } from "~/lib/utils";
import styles from "./hero-sky.module.css";

/** A word of the headline, sent as a message. The answer comes a moment later. */
export function SentWord({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block">
      <span className="animate-bubble-send bg-sent text-sent-foreground inline-block origin-bottom-right rounded-[0.46em] rounded-br-[0.12em] pt-[0.05em] pr-[0.33em] pb-[0.15em] pl-[0.285em] tracking-[-0.042em]">
        {children}
      </span>
      <span
        aria-hidden
        style={{ animationDelay: "700ms" }}
        className={cn(
          styles.paper,
          "animate-reaction-in bg-popover absolute top-[calc(100%-0.55rem)] -left-7 origin-bottom-left rounded-[1.25rem] rounded-bl-md px-4 py-2 text-[1.0625rem] leading-6 font-normal tracking-[-0.01em] shadow-[0_6px_20px_-8px_rgb(20_40_80/0.35)] md:top-[calc(100%-0.8rem)] md:-left-[1.4rem] md:text-lg",
        )}
      >
        On it.
      </span>
    </span>
  );
}
