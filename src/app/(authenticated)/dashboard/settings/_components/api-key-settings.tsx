"use client";

import { useEffect, useRef, useState } from "react";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Skeleton } from "~/components/ui/skeleton";
import { ApiKeyForm } from "./api-key-form";
import { ApiKeyStatus } from "./api-key-status";
import { SettingsCard } from "./settings-card";

export function ApiKeySettings() {
  const [isReplacing, setIsReplacing] = useState(false);
  const {
    data: ownKey,
    isLoading,
    refetch,
  } = trpc.ownKey.get.useQuery(undefined, { refetchOnMount: "always" });

  // What was pressed is gone with the view that had it
  const cardRef = useRef<HTMLDivElement>(null);
  const view = !ownKey ? "empty" : isReplacing ? "replacing" : "stored";
  const lastViewRef = useRef<typeof view | null>(null);
  useEffect(() => {
    if (ownKey === undefined) return;
    const isFirst = lastViewRef.current === null;
    const hasChanged = lastViewRef.current !== view;
    lastViewRef.current = view;
    // The field of a key that replaces another takes it by itself
    if (!isFirst && hasChanged && view !== "replacing") cardRef.current?.focus();
  }, [ownKey, view]);

  if (isLoading) return <Skeleton className="rounded-panel h-28 w-full" />;
  // Not while there is something to show, or a pasted key would be lost
  if (ownKey === undefined) {
    return (
      <ErrorDisplay
        message="Your API key couldn't be loaded."
        retryText="Try again"
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div ref={cardRef} tabIndex={-1} className="outline-none">
      <SettingsCard>
        {ownKey && !isReplacing ? (
          <ApiKeyStatus
            ownKey={ownKey}
            onReplace={() => setIsReplacing(true)}
          />
        ) : (
          <ApiKeyForm
            onSaved={() => setIsReplacing(false)}
            onCancel={ownKey ? () => setIsReplacing(false) : undefined}
          />
        )}
      </SettingsCard>
      <p className="text-muted-foreground text-detail mt-3 max-w-prose px-4">
        Apart from a quick check, your key is used only when the free use has run
        out or our own access to Claude doesn&apos;t work, also for scheduled
        tasks. Anthropic bills you for that, and you can set a spending limit in
        the Claude Console. It&apos;s stored encrypted and never shown again.
      </p>
    </div>
  );
}
