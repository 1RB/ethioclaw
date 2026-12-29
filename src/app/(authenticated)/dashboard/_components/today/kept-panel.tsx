"use client";

import { useLayoutEffect, useRef } from "react";
import { ChevronUp } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { PanelCard } from "../panel/panel-card";
import { useOpenRow } from "../shell/use-open-row";
import { useRowRef } from "../shell/use-row-ref";
import { PanelTile } from "./panel-tile";

interface KeptPanelProps {
  panel: RouterOutputs["assistant"]["listPanels"][number];
  now: number;
}

/** A tile, or once it is open the whole panel over the full width. */
export function KeptPanel({ panel, now }: KeptPanelProps) {
  const id = `panel-${panel.id}`;
  const isOpen = useOpenRow(({ openId }) => openId === id);
  const ref = useRowRef<HTMLLIElement>(id);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const isToggledRef = useRef(false);

  // The tile and Close take each other's place, so the focus goes along
  useLayoutEffect(() => {
    if (!isToggledRef.current) return;
    isToggledRef.current = false;
    toggleRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  const handleToggle = () => {
    isToggledRef.current = true;
    useOpenRow.getState().toggle(id);
  };

  return (
    <li
      ref={ref}
      className={cn("min-w-0 scroll-mt-4", isOpen && "col-span-full")}
    >
      {isOpen ? (
        <div className="transition-opacity duration-160 starting:opacity-0">
          <PanelCard panel={panel} now={now} />
          <Button
            ref={toggleRef}
            variant="ghost"
            size="fit"
            aria-expanded
            aria-label={`Close ${panel.title}`}
            className="text-muted-foreground mt-1 -ml-3 px-3 font-normal"
            onClick={handleToggle}
          >
            Close
            <ChevronUp />
          </Button>
        </div>
      ) : (
        <PanelTile
          panel={panel}
          now={now}
          buttonRef={toggleRef}
          onOpen={handleToggle}
        />
      )}
    </li>
  );
}
