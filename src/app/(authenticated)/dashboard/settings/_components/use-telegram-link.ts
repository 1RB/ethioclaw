"use client";

import { useEffect, useState } from "react";
import moment from "moment";
import { trpc } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";

const TICK_MS = 5_000;
const POLL_MS = 3_000;

/** Creates a Telegram link, waits for it to be used, and notices when it expires. */
export function useTelegramLink() {
  const [times, setTimes] = useState({ now: 0, expiresAt: 0 });
  const linkTelegram = trpc.trustclaw.linkTelegram.useMutation({
    onError: trpcToastOnError,
    // Counted from now on this device, so a wrong clock can't expire it early.
    onSuccess: ({ expiresInMs }) => {
      const now = moment().valueOf();
      setTimes({ now, expiresAt: now + expiresInMs });
    },
  });
  const { token, botUsername } = linkTelegram.data ?? {};
  const remainingMs = times.expiresAt - times.now;
  const isExpired = !!token && remainingMs <= 0;
  const isWaiting = !!token && !isExpired;

  // An interval rather than one timeout, which a sleeping phone would delay.
  useEffect(() => {
    if (!isWaiting) return;
    const interval = setInterval(
      () => setTimes((prev) => ({ ...prev, now: moment().valueOf() })),
      TICK_MS,
    );
    return () => clearInterval(interval);
  }, [isWaiting]);

  const { data } = trpc.trustclaw.getInstance.useQuery(undefined, {
    refetchInterval: (query) =>
      isWaiting && !query.state.data?.instance?.telegramChatId
        ? POLL_MS
        : false,
  });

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
      isWaiting && token && botUsername
        ? {
            token,
            botUsername,
            minutesLeft: Math.ceil(remainingMs / 60_000),
          }
        : null,
    isExpired,
    isCreating: linkTelegram.isPending,
    createLink,
    reset: linkTelegram.reset,
  };
}
