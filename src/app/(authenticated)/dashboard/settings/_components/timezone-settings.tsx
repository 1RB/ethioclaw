"use client";

import { useId } from "react";
import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { CHOSEN_UTC } from "./account-timezone";
import { SettingsCard } from "./settings-card";
import { TimeThere } from "./time-there";
import { TimezoneSelect } from "./timezone-select";
import { useDeviceTimezone } from "./use-device-timezone";

export function TimezoneSettings({
  currentTimezone,
}: {
  currentTimezone: string;
}) {
  const timeId = useId();
  const deviceTimezone = useDeviceTimezone();
  const utils = trpc.useUtils();
  const current = currentTimezone === CHOSEN_UTC ? "UTC" : currentTimezone;

  const updateSettings = trpc.trustclaw.updateSettings.useMutation({
    onError: trpcToastOnError,
    onSuccess: async () => {
      void utils.assistant.getOverview.invalidate();
      await utils.trustclaw.getInstance.invalidate();
    },
  });

  const saving = updateSettings.isPending && updateSettings.variables.timezone;
  const selected = saving ? (saving === CHOSEN_UTC ? "UTC" : saving) : current;

  const handleChange = async (timezone: string) => {
    try {
      await updateSettings.mutateAsync({
        timezone: timezone === "UTC" ? CHOSEN_UTC : timezone,
      });
      showSuccessToast("Time zone updated");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <SettingsCard>
      <TimezoneSelect
        aria-label="Time zone"
        aria-describedby={timeId}
        className="pointer-fine:h-9"
        value={selected}
        disabled={updateSettings.isPending}
        onChange={(event) => void handleChange(event.target.value)}
      />
      <TimeThere id={timeId} timezone={selected} />
      {deviceTimezone && deviceTimezone !== selected && (
        <Button
          variant="ghost"
          size="fit"
          className="mt-1 -ml-3 px-3"
          disabled={updateSettings.isPending}
          onClick={() => void handleChange(deviceTimezone)}
        >
          Use this device&apos;s time zone
        </Button>
      )}
    </SettingsCard>
  );
}
