"use client";

import { ErrorBoundary } from "~/components/core/error-boundary";
import { Row } from "../../_components/shell/row";
import { DangerZone } from "./danger-zone";
import { ModelSettings } from "./model-settings";
import { UsageSettings } from "./usage-settings";

export function AdvancedSettings({ currentModel }: { currentModel: string }) {
  return (
    <Row id="setting-advanced" title="Model, usage and deleting">
      <div className="divide-border divide-y">
        <ErrorBoundary>
          <ModelSettings currentModel={currentModel} />
        </ErrorBoundary>
        <ErrorBoundary>
          <UsageSettings />
        </ErrorBoundary>
        <ErrorBoundary>
          <DangerZone />
        </ErrorBoundary>
      </div>
    </Row>
  );
}
