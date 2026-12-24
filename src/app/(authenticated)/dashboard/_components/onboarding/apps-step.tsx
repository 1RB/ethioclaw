"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { AppConnectRow } from "./app-connect-row";
import { AppsStepSkeleton } from "./apps-step.skeleton";

interface AppsStepProps {
  finishing: boolean;
  onNext: () => void;
}

export function AppsStep({ finishing, onNext }: AppsStepProps) {
  const [opened, setOpened] = useState<string[]>([]);

  // Every fetch starts new sign-in requests, so links are fetched once and only
  // the connection status is polled.
  const { data, isLoading, error, refetch } =
    trpc.trustclaw.getIntegrationAuthLinks.useQuery(undefined, {
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    });

  const integrations = data?.integrations ?? [];

  const { data: status } = trpc.trustclaw.checkConnectionStatus.useQuery(
    { toolkits: integrations.map((i) => i.toolkit) },
    {
      enabled: integrations.length > 0,
      refetchOnMount: "always",
      refetchOnWindowFocus: "always",
      refetchInterval: (query) => {
        const done = (query.state.data?.statuses ?? [])
          .filter((s) => s.connected)
          .map((s) => s.toolkit);
        return opened.every((toolkit) => done.includes(toolkit))
          ? false
          : 4_000;
      },
    },
  );

  const connected = new Set([
    ...integrations.filter((i) => i.connected).map((i) => i.toolkit),
    ...(status?.statuses ?? [])
      .filter((s) => s.connected)
      .map((s) => s.toolkit),
  ]);

  return (
    <>
      {isLoading ? (
        <AppsStepSkeleton />
      ) : error ? (
        <div className="border-border border-y py-5">
          <p className="text-row">
            The app list couldn&apos;t be loaded. Try again, or connect apps
            later from the Apps page.
          </p>
          <Button
            variant="outline"
            className="mt-4 h-11 shadow-none"
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <ul className="divide-border border-border divide-y border-y">
          {integrations.map((integration) => (
            <AppConnectRow
              key={integration.toolkit}
              integration={integration}
              connected={connected.has(integration.toolkit)}
              waiting={opened.includes(integration.toolkit)}
              onOpen={() =>
                setOpened((prev) => [
                  ...new Set([...prev, integration.toolkit]),
                ])
              }
            />
          ))}
        </ul>
      )}
      <p className="text-muted-foreground text-row mt-4 leading-relaxed">
        More apps are on the Apps page, or ask your assistant for one.
      </p>
      <Button
        variant={connected.size > 0 ? "default" : "outline"}
        className="mt-8 h-11 w-full shadow-none"
        disabled={finishing}
        onClick={onNext}
      >
        {finishing && <Spinner />}
        {connected.size > 0 ? "Continue" : "Skip for now"}
      </Button>
    </>
  );
}
