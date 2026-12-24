"use client";

import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { CHOSEN_UTC, getTimezoneOffer } from "./account-timezone";
import { useDeviceTimezone } from "./use-device-timezone";

/** Asks people whose account never got a timezone to pick this device's or UTC. */
export function TimezoneOffer({ savedTimezone }: { savedTimezone: string }) {
  const offer = getTimezoneOffer(savedTimezone, useDeviceTimezone());
  const utils = trpc.useUtils();
  const updateSettings = trpc.trustclaw.updateSettings.useMutation({
    onError: trpcToastOnError,
    onSuccess: async () => {
      await Promise.all([
        utils.assistant.getOverview.invalidate(),
        utils.trustclaw.getInstance.invalidate(),
      ]);
    },
  });

  if (!offer) return null;
  const place = offer.replace(/_/g, " ");

  const handleChoose = async (timezone: string) => {
    try {
      await updateSettings.mutateAsync({ timezone });
      showSuccessToast(
        `Time zone set to ${timezone === CHOSEN_UTC ? "UTC" : place}`,
      );
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <div className="border-border bg-card rounded-panel text-row border p-4">
      <p className="font-medium">Which time zone should your assistant use?</p>
      <p className="text-muted-foreground mt-1 max-w-prose">
        Your account is on UTC, but this device is on {place}. Tasks you already
        have don&apos;t change.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          className="h-11 max-w-full pointer-fine:h-9"
          disabled={updateSettings.isPending}
          onClick={() => void handleChoose(offer)}
        >
          {updateSettings.isPending && <Spinner />}
          <span className="truncate">Use {place}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="h-11 pointer-fine:h-9"
          disabled={updateSettings.isPending}
          onClick={() => void handleChoose(CHOSEN_UTC)}
        >
          Keep UTC
        </Button>
      </div>
    </div>
  );
}
