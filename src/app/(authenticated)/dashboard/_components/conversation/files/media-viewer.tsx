"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useCloseWatcher } from "../actions/use-close-watcher";
import { MediaTrack, type MediaTrackHandle } from "./media-track";
import { saveFile } from "./save-file";
import type { ShownFile } from "./shown-file";

const BUTTON =
  "press bg-secondary text-secondary-foreground focus-visible:ring-ring pointer-events-auto flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 disabled:opacity-0";

interface MediaViewerProps {
  items: ShownFile[];
  /** The one to begin with, or null while it is closed. */
  opened: ShownFile | null;
  onClose: () => void;
}

/** Pictures and videos of one message over the whole screen, side by side. */
export function MediaViewer({ items, opened, onClose }: MediaViewerProps) {
  const trackRef = useRef<MediaTrackHandle>(null);
  const start = Math.max(0, opened ? items.indexOf(opened) : 0);
  const [index, setIndex] = useState(start);
  const [openedBefore, setOpenedBefore] = useState(opened);
  if (opened !== openedBefore) {
    setOpenedBefore(opened);
    if (opened) setIndex(start);
  }
  const isOpen = opened !== null;
  useCloseWatcher(isOpen, onClose);
  const current = items[index];
  const hasSeveral = items.length > 1;

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 fixed inset-0 z-50 duration-150" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // Or the arrow keys would show a ring around a button
            event.preventDefault();
            if (event.currentTarget instanceof HTMLElement) {
              event.currentTarget.focus();
            }
          }}
          onKeyDown={(event) => {
            if (event.target instanceof HTMLVideoElement) return;
            if (event.key === "ArrowLeft") trackRef.current?.show(index - 1);
            else if (event.key === "ArrowRight") {
              trackRef.current?.show(index + 1);
            } else return;
            event.preventDefault();
          }}
          // The message around it would open its menu
          onContextMenu={(event) => event.stopPropagation()}
          className="fixed inset-0 z-50 outline-none"
        >
          <Dialog.Title className="sr-only">
            {current?.type === "file" ? current.name : "Photo"}
          </Dialog.Title>
          <MediaTrack
            ref={trackRef}
            items={items}
            start={index}
            current={index}
            onChange={setIndex}
            onClose={onClose}
          />
          <div className="pointer-events-none absolute inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] flex items-center gap-2">
            {hasSeveral && (
              <p
                role="status"
                className="bg-secondary text-secondary-foreground text-detail rounded-full px-3 py-1.5 tabular-nums"
              >
                {index + 1} of {items.length}
              </p>
            )}
            <span className="flex-1" />
            {current && (
              <button
                type="button"
                aria-label="Download"
                onClick={() => saveFile(current)}
                className={BUTTON}
              >
                <Download className="size-5" />
              </button>
            )}
            <Dialog.Close aria-label="Close" className={BUTTON}>
              <X className="size-5" />
            </Dialog.Close>
          </div>
          {hasSeveral && (
            <div className="pointer-events-none absolute inset-x-3 top-1/2 hidden -translate-y-1/2 justify-between pointer-fine:flex">
              <button
                type="button"
                aria-label="Previous"
                disabled={index === 0}
                onClick={() => trackRef.current?.show(index - 1)}
                className={BUTTON}
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Next"
                disabled={index === items.length - 1}
                onClick={() => trackRef.current?.show(index + 1)}
                className={BUTTON}
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
