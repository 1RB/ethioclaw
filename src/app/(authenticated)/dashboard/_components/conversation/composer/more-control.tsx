"use client";

import { useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { Plus } from "lucide-react";
import { trpc } from "~/clients/trpc";
import { keepOpenForToasts } from "~/components/core/toast-layer";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { useCloseWatcher } from "../actions/use-close-watcher";
import { ComposerButton } from "./composer-button";
import { MoreMenu, type MoreAction } from "./more-menu";

/** A second tap this soon was still meant for the +. */
const DOUBLE_TAP_MS = 400;

const keepFocus = (event: React.MouseEvent) => event.preventDefault();

interface MoreControlProps {
  /** It keeps its place while there is nothing to add to. */
  isDisabled: boolean;
  canTalk: boolean;
  onPick: (action: MoreAction) => void;
}

/** The + at the start of the field. Its menu grows out of it and leaves the keyboard up. */
export function MoreControl({ isDisabled, canTalk, onPick }: MoreControlProps) {
  const [isOpen, setIsOpen] = useState(false);
  const openedAtRef = useRef(-Infinity);
  /** With a finger or a mouse, whoever was writing goes on writing. */
  const keepsFieldRef = useRef(false);
  const isByKeyRef = useRef(false);
  // Asked for ahead, so that the chips don't push the rest down as it opens.
  const { data: panels } = trpc.assistant.listPanels.useQuery();
  const close = () => setIsOpen(false);
  useCloseWatcher(isOpen, close);

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        if (open) openedAtRef.current = performance.now();
        setIsOpen(open && !isDisabled);
      }}
    >
      <PopoverTrigger asChild>
        <ComposerButton
          label="Add and more"
          aria-disabled={isDisabled}
          onMouseDown={keepFocus}
          onClick={({ detail }) => {
            isByKeyRef.current = detail === 0;
            keepsFieldRef.current =
              detail > 0 &&
              document.activeElement instanceof HTMLTextAreaElement;
          }}
          className="text-foreground col-start-1 row-start-1 ml-1.5 group-data-long/field:row-start-2 aria-disabled:opacity-40"
        >
          <Plus
            className={`ease-spring-ui size-5.5! transition-[rotate] duration-200 ${isOpen ? "rotate-45" : ""}`}
          />
        </ComposerButton>
      </PopoverTrigger>
      {isOpen &&
        // Takes the tap outside, which would otherwise also press what is there
        createPortal(
          <div
            aria-hidden
            className="fixed inset-0 z-40"
            onMouseDown={keepFocus}
            onClick={() => {
              const since = performance.now() - openedAtRef.current;
              if (since > DOUBLE_TAP_MS) close();
            }}
          />,
          document.body,
        )}
      <PopoverContent
        aria-label="Add and more"
        side="top"
        align="start"
        sideOffset={14}
        alignOffset={-6}
        collisionPadding={8}
        onPointerDownOutside={(event) => event.preventDefault()}
        onFocusOutside={keepOpenForToasts}
        onOpenAutoFocus={(event) => {
          // Only the keyboard starts at the first one
          if (isByKeyRef.current) return;
          event.preventDefault();
          if (keepsFieldRef.current) return;
          if (event.target instanceof HTMLElement) {
            event.target.focus({ preventScroll: true });
          }
        }}
        onCloseAutoFocus={(event) => {
          if (keepsFieldRef.current) event.preventDefault();
        }}
        className="rounded-panel shadow-overlay ease-spring-ui motion-safe:data-[state=open]:zoom-in-90! motion-safe:data-[state=closed]:zoom-out-97! data-[side=top]:slide-in-from-bottom-0! max-h-(--radix-popover-content-available-height) w-[min(20rem,calc(100vw-1rem))] overflow-y-auto overscroll-contain duration-200 data-[state=closed]:duration-120 data-[state=closed]:ease-out"
      >
        <MoreMenu
          pinned={panels?.filter(({ pinned }) => pinned) ?? []}
          canTalk={canTalk}
          onPick={(action) => {
            // It moves the focus to the field, so nothing may take it back
            if (action === "crew") keepsFieldRef.current = true;
            flushSync(close);
            onPick(action);
          }}
          onLeave={close}
        />
      </PopoverContent>
    </Popover>
  );
}
