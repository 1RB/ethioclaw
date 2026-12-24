"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "~/components/ui/button";
import { saveFirstMessage } from "~/lib/first-message";
import { STARTERS, type StarterKey } from "~/lib/starters";
import { cn } from "~/lib/utils";
import { openAccountPanel } from "./account-panel-store";
import { useAccountPanel } from "./use-account-panel";

interface FirstMessageStartersProps {
  /** Leads to their conversation instead of the account panel. */
  isSignedIn?: boolean;
  className?: string;
}

/** The suggestions. Until this code has arrived they are links that open the same panel. */
export function FirstMessageStarters({
  isSignedIn = false,
  className,
}: FirstMessageStartersProps) {
  useAccountPanel();
  const router = useRouter();

  const handleClick = (event: MouseEvent, start: StarterKey) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    saveFirstMessage({ start });
    if (isSignedIn) router.push("/dashboard");
    else openAccountPanel();
  };

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {STARTERS.map(({ key, label }) => (
        <Button
          key={key}
          asChild
          variant="outline"
          size="touch"
          className="h-auto min-h-11 max-w-full rounded-full py-2 text-left font-normal text-balance whitespace-normal"
        >
          <Link
            href={`/login?mode=register&start=${key}`}
            onClick={(event) => handleClick(event, key)}
          >
            {label}
          </Link>
        </Button>
      ))}
    </div>
  );
}
