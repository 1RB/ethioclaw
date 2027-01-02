"use client";

import { useEffect, useRef } from "react";
import { trpc } from "~/clients/trpc";
import { useConversation } from "../../_components/conversation/store/use-conversation";
import { getDoor, SETTINGS_PATH } from "../../_components/shell/screens";
import { useShell } from "../../_components/shell/shell-context";

/**
 * What it knows and can use also changes in the thread: it remembers something,
 * an app gets connected there, or its browser signs in to a site. The door stays
 * mounted, so opening it counts, and so does any page behind it.
 */
export function useSettingsSync(): void {
  const utils = trpc.useUtils();
  const isShown = getDoor(useShell().path) === SETTINGS_PATH;
  const isWorking = useConversation(({ run }) => run !== null);
  const isDue = isShown && !isWorking;
  const wasDueRef = useRef(isDue);

  useEffect(() => {
    const wasDue = wasDueRef.current;
    wasDueRef.current = isDue;
    if (!isDue || wasDue) return;
    void utils.trustclaw.getMemories.invalidate();
    void utils.assistant.listSavedLogins.invalidate();
    void utils.ownKey.get.invalidate();
    void utils.browser.listSites.invalidate();
    void utils.toolkits.getToolkits.invalidate({ isConnected: true });
  }, [isDue, utils]);
}
