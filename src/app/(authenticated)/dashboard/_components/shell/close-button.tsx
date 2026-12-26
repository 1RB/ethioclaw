"use client";

import { X } from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { useShell } from "./shell-context";

/** Back to the thread. Pages have it on wide screens only, next to their arrow. */
export function CloseButton({ isDoor }: { isDoor: boolean }) {
  const { goBack, closeAll } = useShell();

  return (
    <Button
      variant="ghost"
      size="icon-touch"
      aria-label="Close"
      className={cn(
        "text-muted-foreground ml-auto rounded-full",
        !isDoor && "max-lg:hidden",
      )}
      onClick={isDoor ? goBack : closeAll}
    >
      <X className="size-5!" />
    </Button>
  );
}
