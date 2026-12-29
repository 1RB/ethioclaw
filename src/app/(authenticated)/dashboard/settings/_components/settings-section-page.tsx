"use client";

import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { PageFrame } from "../../_components/shell/page-frame";
import { SECTION_TEXTS, type SettingsSectionName } from "./settings-pages";
import { SettingsSectionContent } from "./settings-section-content";
import { SettingsSkeleton } from "./settings.skeleton";

/** One page of Settings. */
export function SettingsSectionPage({
  section,
}: {
  section: SettingsSectionName;
}) {
  return (
    <PageFrame {...SECTION_TEXTS[section]}>
      <ErrorBoundary>
        <HydrationGate fallback={<SettingsSkeleton />}>
          <SettingsSectionContent section={section} />
        </HydrationGate>
      </ErrorBoundary>
    </PageFrame>
  );
}
