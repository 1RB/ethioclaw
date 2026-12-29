"use client";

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
    <li className="flex items-center justify-between gap-3 px-4 py-2.5">
      <div className="min-w-0">
        <p className="text-row truncate font-medium">{site}</p>
        <p className="text-muted-foreground text-detail truncate">
          Used {moment(visitedAt).fromNow()}
        </p>
      </div>
      <Button
        variant="ghost"
        size="fit"
        className="text-muted-foreground -mr-3 px-3"
        aria-label={`Sign out of ${site}`}
        onClick={onSignOut}
      >
        Sign out
      </Button>
    </li>
  );
}
