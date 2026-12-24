"use client";

import Link from "next/link";
import { Check, ExternalLink } from "lucide-react";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";

interface ConnectionActionsProps {
  connections: Array<{ toolkit: string; redirectUrl: string }>;
}

export function ConnectionActions({ connections }: ConnectionActionsProps) {
  // People come back from the sign-in tab, so check again whenever they do.
  const { data } = trpc.trustclaw.checkConnectionStatus.useQuery(
    { toolkits: connections.map((c) => c.toolkit) },
    { refetchOnWindowFocus: "always" },
  );
  const connected = new Set(
    data?.statuses.filter((s) => s.connected).map((s) => s.toolkit),
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {connections.map(({ toolkit, redirectUrl }) =>
        connected.has(toolkit) ? (
          <p
            key={toolkit}
            className="text-muted-foreground flex h-11 items-center gap-2 px-1 text-sm md:h-9"
          >
            <Check className="size-4" />
            <span>
              <span className="capitalize">{toolkit}</span> connected
            </span>
          </p>
        ) : (
          <Button key={toolkit} asChild className="h-11 md:h-9">
            <Link href={redirectUrl} target="_blank" rel="noopener noreferrer">
              <span>
                Connect <span className="capitalize">{toolkit}</span>
              </span>
              <ExternalLink />
            </Link>
          </Button>
        ),
      )}
    </div>
  );
}
