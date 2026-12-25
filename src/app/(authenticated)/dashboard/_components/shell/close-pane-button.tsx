"use client";

import { X } from "lucide-react";
import { Button } from "~/components/ui/button";
import { useShell } from "./shell-context";

/** Only beside the thread. On phones the back arrow does this. */
export function ClosePaneButton() {
  const { closePane } = useShell();

  return (
    <Button
      variant="ghost"
      size="icon-touch"
      aria-label="Close this panel"
      className="text-muted-foreground max-lg:hidden"
      onClick={closePane}
    >
      <X />
    </Button>
  );
}
