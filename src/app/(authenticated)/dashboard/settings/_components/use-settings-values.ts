"use client";

import { useTheme } from "next-themes";
import { trpc } from "~/clients/trpc";
import type { OwnKeyState } from "~/server/api/routers/trustclaw/ai-limit/ai-usage.schema";
import { getAssistantName } from "~/lib/greeting";
import { CHOSEN_UTC } from "./account-timezone";
import { useNotifications } from "../../_components/notifications/use-notifications";
import { getSiteName } from "./get-site-name";
import type { SettingsPageId } from "./settings-pages";

const KEY_STATES: Record<OwnKeyState, string> = {
  works: "Added",
  refused: "Needs attention",
  no_credit: "Needs attention",
};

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
    ...(sites ?? []).map(({ site }) => getSiteName(site)),
    ...(logins ?? []).map(({ origin }) => getSiteName(new URL(origin).host)),
  ]);
  const zone = data?.timezone === CHOSEN_UTC ? "UTC" : data?.timezone;
  const values: Partial<Record<SettingsPageId, string>> = {
    assistant: data && getAssistantName(data.onboardingState?.name),
    permissions:
      data?.instance?.approvalMode &&
      (data.instance.approvalMode === "ask"
        ? "Asks first"
        : "Acts without asking"),
    toolkits:
      connected > 0
        ? `${connected}${hasMoreApps ? "+" : ""} connected`
        : undefined,
    telegram: data?.instance
      ? data.instance.telegramChatId
        ? "Connected"
        : "Not connected"
      : undefined,
    websites:
      places.size > 0
        ? `${places.size} ${places.size === 1 ? "site" : "sites"}`
        : undefined,
    notifications: device === "on" ? "On" : "Off",
    appearance: THEMES[theme ?? ""] ?? "System",
    "time-zone": zone?.split("/").at(-1)?.replace(/_/g, " "),
    usage: usage && `${usage.percent}% today`,
    "api-key": usage?.ownKey ? KEY_STATES[usage.ownKey] : undefined,
  };

  const hidden = new Set<SettingsPageId>();
  if (!isAvailable || device === null) hidden.add("notifications");
  if (data && !data.telegramConfigured) hidden.add("telegram");
  return { values, hidden };
}
