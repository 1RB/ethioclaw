"use client"

import * as React from "react"
import { bindPersistentLayer } from "@ui-sdk/core"
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@ui-sdk/react/drawer"
import { XIcon } from "lucide-react"

import { TOAST_LAYER_ID } from "~/components/core/toast-layer"
import { cn } from "~/lib/utils"
import type { ResponsiveSheetProps } from "./responsive-sheet"

/** The phone side of ResponsiveSheet. Load it from there only: it is large. */
export function DrawerSheet({
  open,
  onOpenChange,
  title,
  description,
  size = "content",
  footer,
  children,
}: ResponsiveSheetProps) {
  // A drawer that mounts open skips its entrance, so it opens a frame later.
  const [isReady, setIsReady] = React.useState(false)
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setIsReady(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  // Toasts stay on top of the sheet, and pressing one doesn't close it.
  React.useEffect(() => {
    const toasts = document.getElementById(TOAST_LAYER_ID)
    return toasts ? bindPersistentLayer(toasts) : undefined
  }, [])

  return (
    <Drawer open={open && isReady} onOpenChange={onOpenChange}>
      <DrawerBackdrop className="bg-scrim" />
      <DrawerContent
        className={cn(
          "bg-background text-foreground shadow-overlay flex w-full flex-col rounded-t-panel outline-none",
          size === "full"
            ? "h-[calc(100dvh-env(safe-area-inset-top)-1.5rem)]"
            : "max-h-[calc(100dvh-env(safe-area-inset-top)-3rem)]"
        )}
      >
        <div
          aria-hidden
          className="bg-input mx-auto mt-2 h-1 w-9 shrink-0 rounded-full"
        />
        <header className="flex shrink-0 items-center gap-2 pt-1 pr-2 pb-2 pl-4">
          <div className="min-w-0 flex-1">
            <DrawerTitle className="text-card-title break-words">
              {title}
            </DrawerTitle>
            {description && (
              <DrawerDescription className="text-muted-foreground text-detail break-words">
                {description}
              </DrawerDescription>
            )}
          </div>
          <DrawerClose
            aria-label="Close"
            className="press text-muted-foreground focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2"
          >
            <XIcon className="size-5" />
          </DrawerClose>
        </header>
        <div
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4",
            footer ? "pb-4" : "pb-[calc(1rem+env(safe-area-inset-bottom))]"
          )}
        >
          {children}
        </div>
        {footer && (
          <footer className="border-border flex shrink-0 gap-2 border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            {footer}
          </footer>
        )}
      </DrawerContent>
    </Drawer>
  )
}
