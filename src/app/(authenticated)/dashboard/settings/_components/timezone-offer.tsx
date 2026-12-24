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
        utils.assistant.getHome.invalidate(),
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
        `Timezone set to ${timezone === CHOSEN_UTC ? "UTC" : place}`,
      );
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <div className="border-border bg-card rounded-xl border p-4 text-sm">
      <p className="font-medium">Which timezone should your assistant use?</p>
      <p className="text-muted-foreground mt-1 max-w-prose">
        Your account is on UTC, but this device is on {place}. New scheduled
        tasks follow the account. Ones you already have keep their own timezone.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          className="h-11 max-w-full sm:h-9"
          disabled={updateSettings.isPending}
          onClick={() => void handleChoose(offer)}
        >
          {updateSettings.isPending && <Spinner />}
          <span className="truncate">Use {place}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="h-11 sm:h-9"
          disabled={updateSettings.isPending}
          onClick={() => void handleChoose(CHOSEN_UTC)}
        >
          Keep UTC
        </Button>
      </div>
    </div>
  );
}
