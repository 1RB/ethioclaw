"use client";

import { trpc } from "~/clients/trpc";
import { AlertDialog } from "~/components/core/confirm-dialog";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { SettingsCard } from "./settings-card";
import { TelegramLinkSteps } from "./telegram-link-steps";
import { useTelegramLink } from "./use-telegram-link";

export function TelegramSettings() {
  const utils = trpc.useUtils();
  const { isLinked, link, isExpired, isCreating, createLink, reset } =
    useTelegramLink();

  const unlinkTelegram = trpc.trustclaw.unlinkTelegram.useMutation({
    onError: trpcToastOnError,
    onSuccess: async () => {
      reset();
      await utils.trustclaw.getInstance.invalidate();
    },
  });

  const handleUnlink = async () => {
    try {
      await unlinkTelegram.mutateAsync();
      showSuccessToast("Telegram is disconnected");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <SettingsCard>
      {isLinked ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-row font-medium">Connected</p>
          <AlertDialog
            trigger={
              <Button
                variant="outline"
                size="fit"
                disabled={unlinkTelegram.isPending}
              >
                Disconnect
              </Button>
            }
            title="Disconnect Telegram?"
            description="Your assistant won't get messages from Telegram anymore. You can connect it again later."
            confirmLabel="Disconnect"
            onConfirm={handleUnlink}
            isPending={unlinkTelegram.isPending}
          />
        </div>
      ) : link ? (
        <TelegramLinkSteps {...link} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-row font-medium">Not connected</p>
            <p role="status" className="text-muted-foreground text-detail">
              {isExpired
                ? "That link expired before it was used."
                : "You send one message to our bot to link it."}
            </p>
          </div>
          <Button
            variant="outline"
            size="fit"
            disabled={isCreating}
            onClick={() => void createLink()}
          >
            {isCreating && <Spinner />}
            {isExpired ? "Create a new link" : "Connect"}
          </Button>
        </div>
      )}
    </SettingsCard>
  );
}
