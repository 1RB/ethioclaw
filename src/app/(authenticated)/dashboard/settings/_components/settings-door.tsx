"use client";

import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { Skeleton } from "~/components/ui/skeleton";
import { PageFrame } from "../../_components/shell/page-frame";
import { SettingsNav } from "./settings-nav";
import { useSettingsSync } from "./use-settings-sync";
import { useTelegramLinkWatch } from "./use-telegram-link-watch";

/**
 * The second door: the list of everything that can be set. On phones it is a
 * screen, on wide ones the side of the window that Settings opens in.
 */
export function SettingsDoor() {
  useSettingsSync();
  useTelegramLinkWatch();

  return (
    <PageFrame isDoor title="Settings">
      <ErrorBoundary>
        <HydrationGate
          fallback={<Skeleton className="rounded-panel h-96 w-full" />}
        >
          <SettingsNav />
        </HydrationGate>
      </ErrorBoundary>
    </PageFrame>
  );
}
