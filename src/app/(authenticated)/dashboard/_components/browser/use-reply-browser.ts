"use client";

import { useEffect, useState } from "react";
import moment from "moment";
import { useShallow } from "zustand/react/shallow";
import { trpc } from "~/clients/trpc";
import type { ThreadItem } from "../conversation/contract";
import { useConversation } from "../conversation/store/use-conversation";
import { getBrowserWork } from "./get-browser-work";
import { useLiveView } from "./use-live-view";

/** The browser keeps a page for an hour if the user was asked to do something. */
const PAGE_MINUTES = 65;
/** The last picture is taken a moment after the last step. */
const SETTLE_MS = 8_000;
const CHECK_MS = 2_000;
/** The browser of the conversation. A crew member has one of their own. */
const CHAT = "chat";

/** Whether this is the last reply that used the browser in its way. */
function isNewestWork(messages: ThreadItem[], id: string, isCertain: boolean) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message?.role !== "assistant") continue;
    if (message.id === id) return true;
    if (getBrowserWork(message.parts)?.isCertain === isCertain) return false;
  }
  return false;
}

interface UseReplyBrowserOptions {
  messageId: string;
  isLooking: boolean;
  /** Open large, which goes on for as long as there is a page. */
  isOpened: boolean;
}

/** The browser of one reply: live while there is something to see, then a still. */
export function useReplyBrowser({
  messageId,
  isLooking,
  isOpened,
}: UseReplyBrowserOptions) {
  const {
    parts,
    isRunning,
    updatedAt = 0,
    isNewest,
    isRecent,
    isAnswered,
  } = useConversation(
    useShallow(({ messages }) => {
      const at = messages.findIndex(({ id }) => id === messageId);
      const message = messages[at];
      const work = message && getBrowserWork(message.parts);
      return {
        parts: message?.parts,
        isRunning: message?.runStatus === "running",
        updatedAt: message?.updatedAt.getTime(),
        isNewest: work
          ? isNewestWork(messages, messageId, work.isCertain)
          : false,
        isRecent: moment().diff(message?.updatedAt, "minutes") < PAGE_MINUTES,
        isAnswered: messages.slice(at + 1).some(({ role }) => role === "user"),
      };
    }),
  );
  const work = parts ? getBrowserWork(parts) : null;
  const isCertain = work?.isCertain ?? false;
  const isWorking =
    isRunning && work !== null && (isCertain || work.isUnderWay);

  const isOnline = useConversation((state) => state.isOnline);
  const latest = useLiveView({
    messageId,
    session: work?.handOver?.session ?? null,
    isLooking: isLooking && isNewest && (isWorking || isRecent),
    isWorking,
    isOpened,
    steps: work?.callIds.length ?? 0,
  });
  // It can take a while until the stream itself notices
  const isCutOff = !isOnline && latest.status === "live";
  const status = isCutOff ? "lost" : latest.status;
  const { state } = latest;
  const live = { ...latest, status };
  const isOurs = isCertain || (!!state?.session && state.session !== CHAT);
  const isHeld =
    state !== null && (state.control === "user" || state.asked !== null);
  const isLive =
    isNewest &&
    isOurs &&
    ["starting", "live", "lost"].includes(status) &&
    (isWorking || isHeld || isOpened);

  // Also after a card was decided, since the page can be another one then.
  const lastChange = isRunning ? null : updatedAt;
  const [settledAt, setSettledAt] = useState(lastChange);
  const isSettling = settledAt !== lastChange && lastChange !== null;
  useEffect(() => {
    const timer = setTimeout(
      () => setSettledAt(lastChange),
      lastChange === null ? 0 : SETTLE_MS,
    );
    return () => clearTimeout(timer);
  }, [lastChange]);

  const { data: still } = trpc.browser.getStill.useQuery(
    { messageId },
    {
      enabled: isLooking && !isWorking && work !== null,
      staleTime: Infinity,
      refetchInterval: isSettling ? CHECK_MS : false,
    },
  );

  const shown = isLive ? live.size && state?.url : still?.url;
  // A new tab has none
  const url = shown === "" ? null : (shown ?? work?.url ?? null);

  return {
    work,
    live,
    isLive,
    /** Whether there still is a page isn't known yet. */
    isChecking: isNewest && isRecent && status === "off",
    /** The assistant is still at it. */
    isWorking,
    hasControl: isLive && state?.control === "user",
    asked: isLive && state?.control !== "user" ? (state?.asked ?? null) : null,
    /** They were asked to do something there, and by now the page is gone. */
    isMissed: status === "closed" && !!work?.handOver && !isAnswered,
    still: isLive ? null : (still ?? null),
    url,
  };
}
