"use client";

import moment from "moment";
import { trpc } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import { useTelegramLinkStore } from "./telegram-link-store";

/** Makes a Telegram link, and says how it stands. */
export function useTelegramLink() {
  const { token, botUsername, now, expiresAt, setLink, reset } =
    useTelegramLinkStore();
  const linkTelegram = trpc.trustclaw.linkTelegram.useMutation({
    onError: trpcToastOnError,
    // Counted from now on this device, so a wrong clock can't expire it early.
    onSuccess: ({ expiresInMs, token, botUsername }) => {
      const madeAt = moment().valueOf();
      setLink({
        token,
        botUsername: botUsername ?? null,
        now: madeAt,
        expiresAt: madeAt + expiresInMs,
      });
    },
  });
  const { data } = trpc.trustclaw.getInstance.useQuery();
  const remainingMs = expiresAt - now;
  const isExpired = token !== null && remainingMs <= 0;

  const createLink = async () => {
    try {
      await linkTelegram.mutateAsync();
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return {
    isLinked: !!data?.instance?.telegramChatId,
    link:
      token && botUsername && !isExpired
        ? {
            token,
            botUsername,
            minutesLeft: Math.ceil(remainingMs / 60_000),
          }
        : null,
    isExpired,
    isCreating: linkTelegram.isPending,
    createLink,
    reset,
  };
}
