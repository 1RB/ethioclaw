"use client";

import { X } from "lucide-react";
import { Button } from "~/components/ui/button";

interface ActionToastProps {
  message: string;
  action: string;
  onAction: () => void;
  onDismiss: () => void;
}

/** Stays until it is answered, for what would otherwise be lost. */
export function ActionToast({
  message,
  action,
  onAction,
  onDismiss,
}: ActionToastProps) {
  return (
    <div
      role="alert"
      className="border-border bg-popover text-popover-foreground rounded-control shadow-overlay pointer-events-auto flex min-h-13 w-[min(356px,calc(100vw-24px))] items-center border py-1 pr-1 pl-4 text-sm"
    >
      <p className="min-w-0 flex-1 py-2 break-words">{message}</p>
      <Button
        variant="ghost"
        className="text-signal hover:text-signal h-11 px-3"
        onClick={onAction}
      >
        {action}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Dismiss"
        className="text-muted-foreground size-11"
        onClick={onDismiss}
      >
        <X />
      </Button>
    </div>
  );
}
