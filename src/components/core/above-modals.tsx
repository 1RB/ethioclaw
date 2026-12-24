"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface AboveModalsProps {
  id: string;
  children: ReactNode;
}

/**
 * Shows its children above every dialog and sheet, in the browser's top layer.
 * The phone sheet keeps this element usable while it is open.
 */
export function AboveModals({ id, children }: AboveModalsProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = ref.current;
    // Browsers without popovers show it in the page, below open dialogs
    if (!layer || !("showPopover" in layer)) return;
    layer.showPopover();
    return () => layer.hidePopover();
  }, []);

  return (
    <div ref={ref} id={id} popover="manual" className="above-modals">
      {children}
    </div>
  );
}
