"use client";

import { X } from "lucide-react";
import { Button } from "~/components/ui/button";
import { useShell } from "./shell-context";

/** Only on wide screens. On phones the back arrow does this. */
export function CloseWindowButton() {
  const { closeAll } = useShell();

  return (
    <Button
      variant="ghost"
      size="icon-touch"
      aria-label="Close"
      className="text-muted-foreground max-lg:hidden"
      onClick={closeAll}
    >
      <X />
    </Button>
  );
}
