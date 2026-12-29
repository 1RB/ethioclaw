"use client";

import { useEffect } from "react";
import moment from "moment";
import { trpc } from "~/clients/trpc";
import { showSuccessToast } from "~/components/core/toast-notifications";
import { useTelegramLinkStore } from "./telegram-link-store";

const TICK_MS = 5_000;
const POLL_MS = 3_000;

/**
 * Waits for a link to be used, and notices when it expires. It has to be called
 * from something that stays, since Telegram opens elsewhere meanwhile.
 */
export function useTelegramLinkWatch(): void {
  const { token, tick, reset } = useTelegramLinkStore();
  const isWaiting = useTelegramLinkStore(
    (link) => link.token !== null && link.expiresAt > link.now,
  );

  // An interval rather than one timeout, which a sleeping phone would delay.
  useEffect(() => {
    if (!isWaiting) return;
    const interval = setInterval(() => tick(moment().valueOf()), TICK_MS);
    return () => clearInterval(interval);
  }, [isWaiting, tick]);

  const { data } = trpc.trustclaw.getInstance.useQuery(undefined, {
    refetchInterval: (query) =>
      isWaiting && !query.state.data?.instance?.telegramChatId
        ? POLL_MS
        : false,
  });
  const isLinked = !!data?.instance?.telegramChatId;

  useEffect(() => {
    if (!isLinked || token === null) return;
    showSuccessToast("Telegram is connected");
    reset();
  }, [isLinked, token, reset]);
}
