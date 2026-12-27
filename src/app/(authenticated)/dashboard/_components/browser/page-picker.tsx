"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { cn } from "~/lib/utils";
import type { PagePicker as Picker } from "~/server/browser/control/page-picker.schema";

interface PagePickerProps {
  picker: Picker;
  /** Null closes it without a choice. */
  onPick: (value: string | null) => void;
}

/**
 * The menu or date field that they pressed on the page. The browser would open a
 * window for it that isn't part of the picture.
 */
export function PagePicker({ picker, onPick }: PagePickerProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(
    picker.kind === "calendar" ? picker.value : "",
  );
  const title = picker.label || (picker.kind === "choice" ? "Choose" : "Pick");

  useEffect(() => {
    const before = document.activeElement;
    const start = boxRef.current?.querySelector<HTMLElement>("[data-start]");
    start?.focus({ preventScroll: true });
    start?.scrollIntoView({ block: "nearest" });
    return () => {
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div
      ref={boxRef}
      role="group"
      aria-label={title}
      data-own-escape=""
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onPick(null);
      }}
      className="bg-popover text-popover-foreground shadow-overlay rounded-panel animate-in fade-in-0 slide-in-from-bottom-2 absolute inset-x-4 bottom-2 z-10 mx-auto flex max-h-[70%] max-w-sm flex-col overflow-hidden duration-200 lg:bottom-6"
    >
      <div className="flex shrink-0 items-center gap-2 pl-4">
        <p className="text-row min-w-0 flex-1 truncate font-medium">{title}</p>
        <Button
          type="button"
          variant="ghost"
          size="icon-touch"
          aria-label="Close without choosing"
          className="rounded-full"
          onClick={() => onPick(null)}
        >
          <X />
        </Button>
      </div>
      {picker.kind === "choice" ? (
        <ul className="min-h-0 overflow-y-auto overscroll-contain px-1.5 pb-1.5">
          {picker.options.map(({ text, isDisabled }, index) => {
            const isSelected = index === picker.selected;
            return (
              <li key={index}>
                <button
                  type="button"
                  disabled={isDisabled}
                  aria-pressed={isSelected}
                  data-start={isSelected ? "" : undefined}
                  onClick={() => onPick(String(index))}
                  className={cn(
                    "hover:bg-accent focus-visible:ring-ring rounded-control flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left text-base outline-none focus-visible:ring-2 focus-visible:ring-inset disabled:opacity-50",
                    isSelected && "font-medium",
                  )}
                >
                  <span className="min-w-0 flex-1 break-words">
                    {text || "Nothing"}
                  </span>
                  {isSelected && (
                    <Check aria-hidden className="size-4 shrink-0" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <form
          className="flex gap-2 px-3 pt-1 pb-3"
          onSubmit={(event) => {
            event.preventDefault();
            onPick(value);
          }}
        >
          <Input
            data-start=""
            type={picker.type}
            aria-label={title}
            value={value}
            min={picker.min || undefined}
            max={picker.max || undefined}
            onChange={(event) => setValue(event.target.value)}
            className="h-11 min-w-0 flex-1 text-base md:text-base"
          />
          <Button type="submit" size="touch">
            Set
          </Button>
        </form>
      )}
    </div>
  );
}
