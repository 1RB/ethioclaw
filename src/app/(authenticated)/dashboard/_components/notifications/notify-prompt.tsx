"use client";

import { useState } from "react";
import { Bell, Check, X } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { useNotifications } from "./use-notifications";
import { usePromptDismissed } from "./use-prompt-dismissed";

interface NotifyPromptProps {
  /** What the user is waiting for. It decides the wording. */
  reason: "long_work" | "approval";
}

const OFFERS = {
  long_work: "Notify me when it's done",
  approval: "Notify me about approvals",
};

/**
 * Offers notifications where they would help. Shows nothing if they can't work,
 * are on already, reach the user on Telegram, or were declined here before.
 */
export function NotifyPrompt({ reason }: NotifyPromptProps) {
  const { isLoading, device, hasTelegram, turnOn } = useNotifications();
  const { isDismissed, dismiss } = usePromptDismissed();
  const [step, setStep] = useState<"offer" | "asking" | "answered">("offer");

  if (step === "answered" && device === "on") {
    return (
      <p
        role="status"
        className="text-muted-foreground text-detail animate-bubble-in flex min-h-11 items-center gap-1.5"
      >
        <Check className="size-4 shrink-0" />
        Notifications are on.
      </p>
    );
  }
  if (step === "answered" && device === "blocked") {
    return (
      <p
        role="status"
        className="text-muted-foreground text-detail flex min-h-11 items-center"
      >
        Notifications are off. You can allow them in your browser&apos;s
        settings.
      </p>
    );
  }
  if (isLoading || isDismissed || hasTelegram) return null;
  if (device !== "off" && device !== "needs_install") return null;

  const handleTurnOn = async () => {
    setStep("asking");
    await turnOn();
    setStep("answered");
  };

  return (
    <div className="animate-bubble-in flex max-w-full items-center gap-1">
      {device === "off" ? (
        <Button
          variant="outline"
          size="touch"
          className="text-row shrink shadow-none"
          disabled={step === "asking"}
          onClick={() => void handleTurnOn()}
        >
          {step === "asking" ? <Spinner /> : <Bell />}
          {OFFERS[reason]}
        </Button>
      ) : (
        <p className="text-muted-foreground text-detail">
          To be notified on this device, tap Share, then Add to Home Screen.
        </p>
      )}
      <Button
        variant="ghost"
        size="icon-touch"
        className="text-muted-foreground"
        aria-label="Don't offer notifications again"
        onClick={dismiss}
      >
        <X />
      </Button>
    </div>
  );
}
