"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { cn } from "~/lib/utils";
import { ROW_HOVER } from "./row-surface";
import { useOpenRow } from "./use-open-row";
import { useRowRef } from "./use-row-ref";

interface RowProps {
  /** Unique in both doors, such as "task-<id>". */
  id: string;
  title: ReactNode;
  /** How it stands now, at the end of the row. */
  value?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** A line of a door that opens in its place, and closes the one open before. */
export function Row({ id, title, value, className, children }: RowProps) {
  const isOpen = useOpenRow(({ openId }) => openId === id);
  const ref = useRowRef<HTMLDivElement>(id);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // An open row can give way to one with the same id, as the brief does once it
  // is on. The focus was in there.
  useEffect(() => {
    if (
      useOpenRow.getState().openId === id &&
      document.activeElement === document.body
    ) {
      triggerRef.current?.focus({ preventScroll: true });
    }
  }, [id]);

  return (
    <Collapsible
      ref={ref}
      open={isOpen}
      onOpenChange={() => useOpenRow.getState().toggle(id)}
      className={cn(
        "rounded-panel -mx-3 scroll-mt-4 px-3",
        isOpen ? "raised my-1" : ROW_HOVER,
        className,
      )}
    >
      <CollapsibleTrigger
        ref={triggerRef}
        className="group focus-visible:ring-ring text-row rounded-control flex min-h-13 w-full items-center gap-3 py-2 text-left outline-none focus-visible:ring-2"
      >
        <span className="min-w-0 flex-1">{title}</span>
        {value && (
          <span className="text-muted-foreground text-detail max-w-1/2 min-w-0 truncate tabular-nums">
            {value}
          </span>
        )}
        <ChevronDown
          aria-hidden
          className="text-muted-foreground size-4 shrink-0 transition-[rotate] duration-160 group-data-[state=open]:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-1 pb-4 transition-opacity duration-160 starting:opacity-0">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
