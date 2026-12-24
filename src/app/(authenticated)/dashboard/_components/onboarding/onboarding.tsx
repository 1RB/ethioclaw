"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import { AppsStep } from "./apps-step";
import {
  getSetupDefaults,
  type SavedOnboardingState,
} from "./get-setup-defaults";
import type { Step } from "./onboarding.consts";
import { SetupStep } from "./setup-step";
import { StepFrame } from "./step-frame";
import { TelegramStep } from "./telegram-step";

interface OnboardingProps {
  hasExistingInstance: boolean;
  savedState: SavedOnboardingState;
  finishing: boolean;
  onComplete: () => void;
}

export function Onboarding({
  hasExistingInstance,
  savedState,
  finishing,
  onComplete,
}: OnboardingProps) {
  const [step, setStep] = useState<Step>(
    hasExistingInstance ? "apps" : "setup",
  );
  const { data: status } = trpc.trustclaw.getStatus.useQuery();
  const telegramConfigured = status?.telegramConfigured ?? false;
  const total = status ? (telegramConfigured ? 3 : 2) : null;

  if (step === "setup") {
    return (
      <StepFrame
        key={step}
        title="Set up your assistant"
        description="Give it a name and choose how it writes to you."
        position={1}
        total={total}
      >
        <SetupStep
          defaultValues={getSetupDefaults(savedState)}
          onCreated={() => setStep("apps")}
        />
      </StepFrame>
    );
  }

  if (step === "apps") {
    return (
      <StepFrame
        key={step}
        title="Connect your apps"
        description="It can read what you connect. By default it asks before it sends, changes or deletes anything there."
        position={2}
        total={total}
      >
        <AppsStep
          finishing={finishing}
          onNext={() =>
            telegramConfigured ? setStep("telegram") : onComplete()
          }
        />
      </StepFrame>
    );
  }

  return (
    <StepFrame
      key={step}
      title="Use it on Telegram"
      description="Message the same assistant from your phone. You can also set this up later in Settings."
      position={3}
      total={total}
    >
      <TelegramStep
        finishing={finishing}
        onBack={() => setStep("apps")}
        onComplete={onComplete}
      />
    </StepFrame>
  );
}
