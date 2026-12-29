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

let loadedSheet: React.ComponentType<ResponsiveSheetProps> | null = null

const loadDrawerSheet = () =>
  import("./drawer-sheet").then((module) => {
    loadedSheet = module.DrawerSheet
    return module
  })
const DrawerSheet = dynamic(
  () => loadDrawerSheet().then((module) => module.DrawerSheet),
  { ssr: false }
)

/** Fetches the phone sheet ahead of the first tap that needs it. */
export function preloadResponsiveSheet() {
  // Offline it can fail, and opening the sheet asks again
  void loadDrawerSheet().catch(() => undefined)
}

/** `dynamic` suspends even for loaded code, which holds back the first opening. */
function PhoneSheet(props: ResponsiveSheetProps) {
  const [LoadedSheet] = React.useState(() => loadedSheet)
  return LoadedSheet ? <LoadedSheet {...props} /> : <DrawerSheet {...props} />
}

/**
 * A sheet to drag on phones and a side panel on wide screens. Nothing that opens
 * in a Radix portal (Select, Popover, DropdownMenu, Dialog) works inside it on
 * phones: use a native select, or a second step in the same sheet.
 */
export function ResponsiveSheet(props: ResponsiveSheetProps) {
  const isWide = useMediaQuery("(min-width: 64rem)")
  const openerRef = React.useRef<Element | null>(null)
  const [hasOpened, setHasOpened] = React.useState(props.open)
  if (props.open && !hasOpened) setHasOpened(true)

  if (!hasOpened) return null
  if (!isWide) return <PhoneSheet {...props} />

  const { open, onOpenChange, title, description, footer, children } = props
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        // Floats, as the window of Settings does
        className="rounded-panel inset-y-4 right-4 h-auto w-[calc(100%-2rem)] gap-0 overflow-hidden border sm:max-w-md"
        onOpenAutoFocus={(event) => {
          openerRef.current = document.activeElement
          const first =
            event.target instanceof HTMLElement &&
            event.target.querySelector<HTMLElement>("[data-autofocus]")
          if (!first) return
          event.preventDefault()
          first.focus()
        }}
        onCloseAutoFocus={(event) => {
          // Radix only knows a trigger, and these sheets are opened by state
          event.preventDefault()
          const opener = openerRef.current
          if (
            opener instanceof HTMLElement &&
            document.activeElement === document.body
          ) {
            opener.focus({ preventScroll: true })
          }
        }}
        {...(!description && { "aria-describedby": undefined })}
      >
        <SheetHeader className="pr-14">
          <SheetTitle className="break-words">{title}</SheetTitle>
          {description && (
            <SheetDescription className="break-words">
              {description}
            </SheetDescription>
          )}
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1 pb-4">
          {children}
        </div>
        {footer && (
          <SheetFooter className="border-border border-t">{footer}</SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}
