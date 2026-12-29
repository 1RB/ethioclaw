"use client";

import { useTheme } from "next-themes";
import { trpc } from "~/clients/trpc";
import { getAssistantName } from "~/lib/greeting";
import { CHOSEN_UTC } from "./account-timezone";
import { useNotifications } from "../../_components/notifications/use-notifications";
import type { SettingsPageId } from "./settings-pages";

const THEMES: Record<string, string> = { light: "Light", dark: "Dark" };

/**
 * How each setting stands now, for the list. `hidden` are those that this server
 * or this browser doesn't have.
 */
export function useSettingsValues() {
  const { theme } = useTheme();
  const { data } = trpc.trustclaw.getInstance.useQuery();
  const { data: usage } = trpc.trustclaw.getTodayUsage.useQuery();
  const { data: logins } = trpc.assistant.listSavedLogins.useQuery();
  const { data: sites } = trpc.browser.listSites.useQuery();
  const { data: apps, hasNextPage: hasMoreApps } =
    trpc.toolkits.getToolkits.useInfiniteQuery(
      { isConnected: true, limit: 20 },
      { getNextPageParam: (lastPage) => lastPage.nextCursor },
    );
  const { isAvailable, device } = useNotifications();

  const connected = apps?.pages.flatMap(({ items }) => items).length ?? 0;
  const places = new Set([
    ...(sites ?? []).map(({ site }) => site),
    ...(logins ?? []).map(({ origin }) => new URL(origin).host),
  ]);
  const zone = data?.timezone === CHOSEN_UTC ? "UTC" : data?.timezone;
  const values: Partial<Record<SettingsPageId, string>> = {
    assistant: data && getAssistantName(data.onboardingState?.name),
    permissions:
      data?.instance?.approvalMode &&
      (data.instance.approvalMode === "ask" ? "Asks first" : "Never asks"),
    toolkits:
      connected > 0 ? `${connected}${hasMoreApps ? "+" : ""}` : undefined,
    telegram: data?.instance?.telegramChatId ? "Connected" : undefined,
    websites: places.size > 0 ? String(places.size) : undefined,
    notifications: device === "on" ? "On" : "Off",
    appearance: THEMES[theme ?? ""] ?? "System",
    "time-zone": zone?.split("/").at(-1)?.replace(/_/g, " "),
    usage: usage && `${usage.percent}% today`,
  };

  const hidden = new Set<SettingsPageId>();
  if (!isAvailable || device === null) hidden.add("notifications");
  if (data && !data.telegramConfigured) hidden.add("telegram");
  return { values, hidden };
}
