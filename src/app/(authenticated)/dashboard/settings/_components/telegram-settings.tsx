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
import { SettingsSection } from "./settings-section";
import { TelegramLinkSteps } from "./telegram-link-steps";

export function TelegramSettings() {
  const utils = trpc.useUtils();
  const linkTelegram = trpc.trustclaw.linkTelegram.useMutation({
    onError: trpcToastOnError,
  });
  const token = linkTelegram.data?.token ?? null;
  const botUsername = linkTelegram.data?.botUsername ?? null;

  // Polls only while waiting for the user to message the bot.
  const { data } = trpc.trustclaw.getInstance.useQuery(undefined, {
    refetchInterval: token ? 3000 : false,
  });
  const isLinked = !!data?.instance?.telegramChatId;

  const { reset } = linkTelegram;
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

  const handleLink = async () => {
    try {
      await linkTelegram.mutateAsync();
    } catch {
      // trpcToastOnError already told the user
    }
  };

  const handleUnlink = async () => {
    try {
      await unlinkTelegram.mutateAsync();
      showSuccessToast("Telegram is disconnected");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <SettingsSection
      title="Telegram"
      description="Message your assistant from Telegram. It's the same conversation as here."
    >
      {isLinked ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium">Connected</p>
          <AlertDialog
            trigger={
              <Button
                variant="outline"
                className="h-11 sm:h-9"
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
      ) : token && botUsername ? (
        <TelegramLinkSteps token={token} botUsername={botUsername} />
      ) : (
        <Button
          variant="outline"
          className="h-11 sm:h-9"
          disabled={linkTelegram.isPending}
          onClick={() => void handleLink()}
        >
          {linkTelegram.isPending && <Spinner />}
          Connect Telegram
        </Button>
      )}
    </SettingsSection>
  );
}
