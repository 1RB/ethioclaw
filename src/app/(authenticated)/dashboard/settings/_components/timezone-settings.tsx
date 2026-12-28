"use client";

import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { CHOSEN_UTC } from "./account-timezone";
import { SettingsRow } from "./settings-row";
import { TimezoneSelect } from "./timezone-select";
import { useDeviceTimezone } from "./use-device-timezone";

export function TimezoneSettings({
  currentTimezone,
}: {
  currentTimezone: string;
}) {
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
    <SettingsRow
      id="timezone"
      value={selected.split("/").at(-1)?.replace(/_/g, " ")}
      title="Time zone"
      description="Used when you say things like “tomorrow at 9”. Tasks you've already scheduled keep the time zone they were created with."
    >
      <TimezoneSelect
        aria-label="Time zone"
        value={selected}
        disabled={updateSettings.isPending}
        onChange={(event) => void handleChange(event.target.value)}
      />
      {deviceTimezone && deviceTimezone !== selected && (
        <Button
          variant="ghost"
          className="text-row mt-1 -ml-3 h-auto min-h-11 max-w-full px-3 text-left whitespace-normal pointer-fine:min-h-9"
          disabled={updateSettings.isPending}
          onClick={() => void handleChange(deviceTimezone)}
        >
          Use this device&apos;s time zone
        </Button>
      )}
    </SettingsRow>
  );
}
