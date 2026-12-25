"use client";

import { useNotifications } from "./use-notifications";

/**
 * Whether a notice reaches the user once the app is closed, here or on Telegram.
 * Null until it is known. Decides what "You can close this" may promise.
 */
export function useCanBeNotified(): boolean | null {
  const { isLoading, hasTelegram, device } = useNotifications();
  if (isLoading) return null;
  return hasTelegram || device === "on";
}
