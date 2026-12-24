"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import type { RouterInputs } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Label } from "~/components/ui/label";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { AutoModeDialog } from "./auto-mode-dialog";
import { SettingsSection } from "./settings-section";

type ApprovalMode = NonNullable<
  RouterInputs["trustclaw"]["updateSettings"]["approvalMode"]
>;

const MODES = [
  {
    value: "ask",
    label: "Ask me first",
    description:
      "Reading and searching happen freely. Anything that sends, changes, deletes or buys waits until you approve it.",
  },
  {
    value: "auto",
    label: "Act without asking",
    description:
      "Your assistant can send, delete and buy through your connected apps without checking with you.",
  },
] as const;

export function ApprovalSettings({
  currentMode,
}: {
  currentMode: ApprovalMode;
}) {
  const [confirming, setConfirming] = useState(false);
  const utils = trpc.useUtils();
  const updateSettings = trpc.trustclaw.updateSettings.useMutation({
    onError: trpcToastOnError,
    onSuccess: () => utils.trustclaw.getInstance.invalidate(),
  });

  const handleChange = async (approvalMode: ApprovalMode) => {
    try {
      await updateSettings.mutateAsync({ approvalMode });
      showSuccessToast(
        approvalMode === "ask"
          ? "Your assistant will ask first"
          : "Your assistant will act without asking",
      );
    } catch {
      // trpcToastOnError already told the user
    }
    setConfirming(false);
  };

  return (
    <SettingsSection
      title="Approvals"
      description="Decide what your assistant may do on its own."
    >
      <RadioGroup
        aria-label="Approvals"
        value={currentMode}
        disabled={updateSettings.isPending}
        onValueChange={(value) => {
          if (value === "auto") setConfirming(true);
          else void handleChange("ask");
        }}
        className="gap-1"
      >
        {MODES.map((mode) => (
          <Label
            key={mode.value}
            className="flex cursor-pointer items-start gap-3 py-2 leading-normal"
          >
            <RadioGroupItem value={mode.value} className="mt-0.5" />
            <span>
              <span className="text-row block font-medium">{mode.label}</span>
              <span className="text-muted-foreground text-row mt-0.5 block font-normal">
                {mode.description}
              </span>
            </span>
          </Label>
        ))}
      </RadioGroup>
      <AutoModeDialog
        open={confirming}
        onOpenChange={setConfirming}
        isPending={updateSettings.isPending}
        onConfirm={() => void handleChange("auto")}
      />
    </SettingsSection>
  );
}
