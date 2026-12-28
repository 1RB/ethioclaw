"use client";

import { useEffect } from "react";
import { trpc } from "~/clients/trpc";
import { AlertDialog } from "~/components/core/confirm-dialog";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { SettingsRow } from "./settings-row";
import { TelegramLinkSteps } from "./telegram-link-steps";
import { useTelegramLink } from "./use-telegram-link";

export function TelegramSettings() {
  const utils = trpc.useUtils();
  const { isLinked, link, isExpired, isCreating, createLink, reset } =
    useTelegramLink();
  const token = link?.token ?? null;

  useEffect(() => {
    if (isLinked && token) {
      showSuccessToast("Telegram is connected");
      reset();
    }
  }, [isLinked, token, reset]);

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
    <SettingsRow
      id="telegram"
      value={isLinked ? "Connected" : "Not connected"}
      title="Telegram"
      description="Message your assistant from Telegram. It's the same conversation as here."
    >
      {isLinked ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-row font-medium">Connected</p>
          <AlertDialog
            trigger={
              <Button
                variant="outline"
                className="h-11 pointer-fine:h-9"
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
        <div className="space-y-3">
          {isExpired && (
            <p role="status" className="text-row">
              That link expired before it was used.
            </p>
          )}
          <Button
            variant="outline"
            className="h-11 pointer-fine:h-9"
            disabled={isCreating}
            onClick={() => void createLink()}
          >
            {isCreating && <Spinner />}
            {isExpired ? "Create a new link" : "Connect Telegram"}
          </Button>
        </div>
      )}
    </SettingsRow>
  );
}
