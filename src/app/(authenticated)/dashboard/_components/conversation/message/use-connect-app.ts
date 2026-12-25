"use client";

import { useCallback, useEffect } from "react";
import { trpc } from "~/clients/trpc";
import type { ConnectToolkit } from "~/lib/connect-app";
import {
  readConnectingCard,
  setConnectingCard,
} from "../store/connecting-card";
import {
  getConnectStatus,
  setConnectStatus,
  useConnectStatus,
} from "../store/use-connect-status";
import { useConversationActions } from "../store/use-conversation-actions";
import { getBrowserToOpen } from "./in-app-browser";

const MAX_AGE_MS = 60 * 60_000;
const QUIET_PAUSE_MS = 30_000;
const RETURN_PAUSE_MS = 2_000;
const RETURN_CHECKS = 6;

const askedAt = new Map<string, number>();
const busyCards = new Set<string>();

interface ConnectCard {
  replyId: string;
  toolkit: ConnectToolkit;
  createdAt: Date;
  /** Only the newest card for an app has a request to go on with. */
  isNewest: boolean;
}

/** Leads to the app's sign-in and, back from it, has the request go on. */
export function useConnectApp({
  replyId,
  toolkit,
  createdAt,
  isNewest,
}: ConnectCard) {
  const { kick } = useConversationActions();
  const status = useConnectStatus(replyId);
  const { mutateAsync: getAuthLink } = trpc.toolkits.getAuthLink.useMutation();
  const { mutateAsync: finishConnect } =
    trpc.toolkits.finishConnect.useMutation();

  const ask = useCallback(async (): Promise<boolean> => {
    askedAt.set(replyId, Date.now());
    const { status: answer } = await finishConnect({ replyId, toolkit });
    if (answer === "not_connected") return false;
    setConnectStatus(replyId, "connected");
    if (answer === "continuing") kick();
    return true;
  }, [finishConnect, kick, replyId, toolkit]);

  /** For when they just came back: the app can take a moment to be ready. */
  const checkReturn = useCallback(async () => {
    if (busyCards.has(replyId)) return;
    busyCards.add(replyId);
    setConnectStatus(replyId, "checking");
    // The sign-in adds its result, which the server is asked for instead
    if (window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
    let isAnswered = false;
    for (let i = 0; i < RETURN_CHECKS; i++) {
      if (i > 0) await new Promise((next) => setTimeout(next, RETURN_PAUSE_MS));
      try {
        if (await ask()) break;
        isAnswered = true;
      } catch {
        // The next one may get through
      }
    }
    setConnectingCard(null);
    busyCards.delete(replyId);
    if (getConnectStatus(replyId) === "connected") return;
    setConnectStatus(replyId, isAnswered ? "not_connected" : "unknown");
  }, [ask, replyId]);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "hidden") return;
      if (getConnectStatus(replyId) === "connected") return;
      if (readConnectingCard() === replyId) {
        void checkReturn();
        return;
      }
      const isOld = Date.now() - createdAt.getTime() > MAX_AGE_MS;
      const wasAsked =
        Date.now() - (askedAt.get(replyId) ?? 0) < QUIET_PAUSE_MS;
      if (isNewest && !isOld && !wasAsked) void ask().catch(() => undefined);
    };
    check();
    // Back from the sign-in, in this tab, another one or the installed app
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
    };
  }, [ask, checkReturn, createdAt, isNewest, replyId]);

  const open = async () => {
    setConnectStatus(replyId, "opening");
    try {
      const { redirectUrl } = await getAuthLink({
        toolkit,
        returnTo: "thread",
      });
      if (!redirectUrl.startsWith("https://")) throw new Error("Unsafe link");
      setConnectingCard(replyId);
      window.location.assign(redirectUrl);
    } catch {
      setConnectStatus(replyId, "link_failed");
    }
  };

  return {
    status,
    /** `isSure` goes ahead in a browser that Google probably refuses. */
    connect: (isSure = false) => {
      if (!isSure && getBrowserToOpen()) setConnectStatus(replyId, "blocked");
      else void open();
    },
    check: () => void checkReturn(),
  };
}
