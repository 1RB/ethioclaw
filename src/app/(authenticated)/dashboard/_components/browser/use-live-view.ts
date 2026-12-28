"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useStore } from "zustand";
import { useConversation } from "../conversation/store/use-conversation";
import type { LiveViewState } from "./live-view";
import { getLiveView } from "./live-views";

const subscribeToTab = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};

interface UseLiveViewOptions {
  messageId: string;
  session: string | null;
  /** Whether anyone could see it here. A tab in the background never asks. */
  isLooking: boolean;
  isWorking: boolean;
  isOpened: boolean;
  /** Changes with every step, since the next one may open a page again. */
  steps: number;
}

/** Follows the browser of a reply for as long as it is looked at. */
export function useLiveView({
  messageId,
  session,
  isLooking,
  isWorking,
  isOpened,
  steps,
}: UseLiveViewOptions): LiveViewState {
  const view = getLiveView(messageId);
  const instanceId = useConversation((state) => state.instanceId);
  const isTabShown = useSyncExternalStore(
    subscribeToTab,
    () => document.visibilityState === "visible",
    () => false,
  );
  const isWanted = isLooking && isTabShown && instanceId !== "";
  const whoRef = useRef(Symbol("live view"));

  useEffect(() => {
    const who = whoRef.current;
    view.want(
      who,
      isWanted ? { instanceId, session, isWorking, isOpened } : null,
    );
  }, [view, isWanted, instanceId, session, isWorking, isOpened]);
  useEffect(() => {
    const who = whoRef.current;
    return () => view.want(who, null);
  }, [view]);

  useEffect(() => {
    if (isWanted && isWorking) view.lookAgain();
  }, [view, isWanted, isWorking, steps]);
  useEffect(() => {
    const lookAgain = () => view.lookAgain();
    window.addEventListener("online", lookAgain);
    return () => window.removeEventListener("online", lookAgain);
  }, [view]);

  return useStore(view.store);
}
