"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { CHOSEN_UTC } from "./account-timezone";
import { SettingsSection } from "./settings-section";
import { TimezoneSelect } from "./timezone-select";
import { useDeviceTimezone } from "./use-device-timezone";

export function TimezoneSettings({
  currentTimezone,
}: {
  currentTimezone: string;
}) {
  const [edited, setEdited] = useState<string | null>(null);
  const deviceTimezone = useDeviceTimezone();
  const utils = trpc.useUtils();
  const current = currentTimezone === CHOSEN_UTC ? "UTC" : currentTimezone;
  const selected = edited ?? current;

  const updateSettings = trpc.trustclaw.updateSettings.useMutation({
    onError: trpcToastOnError,
    onSuccess: async () => {
      void utils.assistant.getHome.invalidate();
      await utils.trustclaw.getInstance.invalidate();
    },
  });

  const handleSave = async () => {
    try {
      await updateSettings.mutateAsync({
        timezone: selected === "UTC" ? CHOSEN_UTC : selected,
      });
      setEdited(null);
      showSuccessToast("Timezone updated");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <SettingsSection
      title="Timezone"
      description="Used when you say things like “tomorrow at 9”. Tasks you've already scheduled keep the timezone they were created with."
    >
      <TimezoneSelect
        aria-label="Timezone"
        value={selected}
        onChange={(event) => setEdited(event.target.value)}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="h-11 sm:h-9"
          disabled={selected === current || updateSettings.isPending}
          onClick={() => void handleSave()}
        >
          {updateSettings.isPending && <Spinner />}
          Save
        </Button>
        {deviceTimezone && deviceTimezone !== selected && (
          <Button
            variant="ghost"
            className="h-11 sm:h-9"
            onClick={() => setEdited(deviceTimezone)}
          >
            Use this device&apos;s timezone
          </Button>
        )}
      </div>
    </SettingsSection>
  );
}
