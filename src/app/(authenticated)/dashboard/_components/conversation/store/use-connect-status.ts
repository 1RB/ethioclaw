import { create } from "zustand";
import { LOCAL_KEY_PREFIX } from "../contract";

export type ConnectStatus =
  | "idle"
  /** The link is being made, or the browser is leaving. */
  | "opening"
  | "checking"
  | "connected"
  | "not_connected"
  /** There was no answer to whether it is connected. */
  | "unknown"
  | "link_failed"
  /** Google refuses to sign in inside this browser. */
  | "blocked";

interface ConnectStatuses {
  /** By the reply that holds the card. */
  statuses: Record<string, ConnectStatus>;
}

const getKey = (replyId: string) => `${LOCAL_KEY_PREFIX}connected:${replyId}`;

const useStatuses = create<ConnectStatuses>(() => ({ statuses: {} }));

/** An old card asks nobody, so this browser remembers that it did its work. */
function readIsConnected(replyId: string): boolean {
  try {
    return localStorage.getItem(getKey(replyId)) !== null;
  } catch {
    return false;
  }
}

export function getConnectStatus(replyId: string): ConnectStatus {
  const status = useStatuses.getState().statuses[replyId];
  return status ?? (readIsConnected(replyId) ? "connected" : "idle");
}

export function setConnectStatus(replyId: string, status: ConnectStatus) {
  useStatuses.setState(({ statuses }) => ({
    statuses: { ...statuses, [replyId]: status },
  }));
  if (status !== "connected") return;
  try {
    localStorage.setItem(getKey(replyId), "1");
  } catch {
    // It is asked again after a reload
  }
}

export function useConnectStatus(replyId: string): ConnectStatus {
  const status = useStatuses(({ statuses }) => statuses[replyId]);
  return status ?? getConnectStatus(replyId);
}
