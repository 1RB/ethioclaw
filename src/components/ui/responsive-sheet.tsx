"use client"

import * as React from "react"
import dynamic from "next/dynamic"

import { useMediaQuery } from "~/components/core/use-media-query"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet"

export interface ResponsiveSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  /** "full" takes the whole height on phones, for editing or long lists. */
  size?: "content" | "full"
  /** Stays in place below the part that scrolls. */
  footer?: React.ReactNode
  children: React.ReactNode
}

const loadDrawerSheet = () => import("./drawer-sheet")
const DrawerSheet = dynamic(
  () => loadDrawerSheet().then((module) => module.DrawerSheet),
  { ssr: false }
)

/** Fetches the phone sheet ahead of the first tap that needs it. */
export function preloadResponsiveSheet() {
  void loadDrawerSheet()
}

/**
 * A sheet to drag on phones and a side panel on wide screens. Nothing that opens
 * in a Radix portal (Select, Popover, DropdownMenu, Dialog) works inside it on
 * phones: use a native select, or a second step in the same sheet.
 */
export function ResponsiveSheet(props: ResponsiveSheetProps) {
  const isWide = useMediaQuery("(min-width: 64rem)")
  const [hasOpened, setHasOpened] = React.useState(props.open)
  if (props.open && !hasOpened) setHasOpened(true)

  if (!hasOpened) return null
  if (!isWide) return <DrawerSheet {...props} />

  const { open, onOpenChange, title, description, footer, children } = props
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="w-full gap-0 sm:max-w-md"
        {...(!description && { "aria-describedby": undefined })}
      >
        <SheetHeader className="border-border border-b pr-14">
          <SheetTitle className="break-words">{title}</SheetTitle>
          {description && (
            <SheetDescription className="break-words">
              {description}
            </SheetDescription>
          )}
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          {children}
        </div>
        {footer && (
          <SheetFooter className="border-border border-t">{footer}</SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}
