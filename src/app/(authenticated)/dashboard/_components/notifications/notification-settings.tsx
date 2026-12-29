"use client";

import { useState } from "react";
import { Label } from "~/components/ui/label";
import { Skeleton } from "~/components/ui/skeleton";
import { Switch } from "~/components/ui/switch";
import type { DevicePush } from "./read-device-push";
import { SettingsCard } from "../../settings/_components/settings-card";
import { useNotifications } from "./use-notifications";

const HINTS: Record<DevicePush, string | null> = {
  on: null,
  off: null,
  blocked:
    "Notifications are blocked. Allow them for this site in your browser's settings, then come back.",
  needs_install:
    "Tap Share, then Add to Home Screen. Open EthioClaw from there and turn on notifications here.",
  unsupported: "This browser can't show notifications.",
};

/** The switch for this device. */
export function NotificationSettings() {
  const { isLoading, isAvailable, device, hasTelegram, turnOn, turnOff } =
    useNotifications();
  // Where the switch is going, until the browser and the server agree
  const [next, setNext] = useState<boolean | null>(null);
  if (isLoading) return <Skeleton className="rounded-panel h-19 w-full" />;
  if (!isAvailable || device === null) {
    return (
      <p className="text-row">Notifications aren&apos;t available here yet.</p>
    );
  }

  const problem = HINTS[device];
  const hint =
    problem ??
    (hasTelegram && device === "off"
      ? "Until you turn this on, notices go to Telegram."
      : null);
  const handleChange = async (checked: boolean) => {
    setNext(checked);
    await (checked ? turnOn() : turnOff());
    setNext(null);
  };

  return (
    <SettingsCard>
      <Label
        htmlFor="notifications"
        className="flex min-h-11 items-center justify-between gap-4 leading-normal"
      >
        <span className="text-row font-medium">On this device</span>
        <Switch
          id="notifications"
          checked={next ?? device === "on"}
          disabled={next !== null || problem !== null}
          aria-describedby={hint ? "notifications-hint" : undefined}
          onCheckedChange={(checked) => void handleChange(checked)}
        />
      </Label>
      {hint && (
        <p
          id="notifications-hint"
          className="text-muted-foreground text-detail"
        >
          {hint}
        </p>
      )}
    </SettingsCard>
  );
}
