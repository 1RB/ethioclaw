"use client";

import { LogOut } from "lucide-react";
import moment from "moment";
import { Button } from "~/components/ui/button";
import type { RouterOutputs } from "~/clients/trpc";

interface SignedInSiteRowProps {
  site: RouterOutputs["browser"]["listSites"][number];
  onSignOut: () => void;
}

export function SignedInSiteRow({
  site: { site, visitedAt },
  onSignOut,
}: SignedInSiteRowProps) {
  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="text-row truncate font-medium">{site}</p>
        <p className="text-muted-foreground text-detail truncate">
          Used {moment(visitedAt).fromNow()}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon-touch"
        className="text-muted-foreground -mr-2"
        aria-label={`Sign out of ${site}`}
        onClick={onSignOut}
      >
        <LogOut className="size-4.5" />
      </Button>
    </li>
  );
}
