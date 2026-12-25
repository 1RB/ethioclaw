"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Plus } from "lucide-react";
import { trpc } from "~/clients/trpc";
import { useMediaQuery } from "~/components/core/use-media-query";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import {
  preloadResponsiveSheet,
  ResponsiveSheet,
} from "~/components/ui/responsive-sheet";
import { ComposerButton } from "./composer-button";
import { focusComposer } from "./composer-focus";
import { MoreMenu, type MoreAction } from "./more-menu";

/** After the thread had its turn, and before anyone gets to the +. */
const PRELOAD_MS = 1_000;

const PLUS =
  "glass text-foreground aria-disabled:opacity-40 pointer-events-auto my-0 size-11 after:inset-0";

interface MoreControlProps {
  /** It keeps its place while there is nothing to add to. */
  isDisabled: boolean;
  canTalk: boolean;
  onPick: (action: MoreAction) => void;
}

/** The + beside the field: a sheet on phones, a small popover on wide screens. */
export function MoreControl({ isDisabled, canTalk, onPick }: MoreControlProps) {
  const [isOpen, setIsOpen] = useState(false);
  const isWide = useMediaQuery("(min-width: 64rem)");
  // Asked for ahead, so that the chips don't push the rest down as it opens.
  const { data: panels } = trpc.assistant.listPanels.useQuery();
  // Mention moves the focus to the field, so nothing may take it back.
  const keepsFocusRef = useRef(true);

  useEffect(() => {
    if (isWide) return;
    const timer = setTimeout(preloadResponsiveSheet, PRELOAD_MS);
    return () => clearTimeout(timer);
  }, [isWide]);

  const menu = (
    <MoreMenu
      pinned={panels?.filter(({ pinned }) => pinned) ?? []}
      canTalk={canTalk}
      onPick={(action) => {
        keepsFocusRef.current = action !== "mention";
        flushSync(() => setIsOpen(false));
        onPick(action);
      }}
      onLeave={() => setIsOpen(false)}
    />
  );

  if (isWide) {
    return (
      <Popover
        open={isOpen}
        onOpenChange={(open) => setIsOpen(open && !isDisabled)}
      >
        <PopoverTrigger asChild>
          <ComposerButton
            label="Add and more"
            aria-disabled={isDisabled}
            className={PLUS}
          >
            <Plus className="size-6!" />
          </ComposerButton>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="start"
          sideOffset={12}
          onOpenAutoFocus={() => (keepsFocusRef.current = true)}
          onCloseAutoFocus={(event) => {
            if (!keepsFocusRef.current) event.preventDefault();
          }}
          className="rounded-panel shadow-overlay max-h-(--radix-popover-content-available-height) w-80 overflow-y-auto"
        >
          {menu}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <>
      <ComposerButton
        label="Add and more"
        className={PLUS}
        aria-disabled={isDisabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onPointerDown={preloadResponsiveSheet}
        onClick={() => {
          if (isDisabled) return;
          keepsFocusRef.current = true;
          setIsOpen(true);
        }}
        onFocus={() => {
          // The closing sheet hands the focus back here a moment later.
          if (!keepsFocusRef.current) queueMicrotask(focusComposer);
          keepsFocusRef.current = true;
        }}
      >
        <Plus className="size-6!" />
      </ComposerButton>
      <ResponsiveSheet open={isOpen} onOpenChange={setIsOpen} title="More">
        {menu}
      </ResponsiveSheet>
    </>
  );
}
