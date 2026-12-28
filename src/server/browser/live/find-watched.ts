import {
  CHAT,
  findSession,
  getSessionKey,
  hasUserControl,
  listSessions,
  type BrowserSession,
} from "../session-store";

/**
 * The session to show: the one that was asked for, the one the user has, the one
 * where something happens, or the last one that was used.
 */
export function findWatched(
  instanceId: string,
  scope: string | null,
): [string, BrowserSession] | null {
  if (scope !== null) {
    const key = getSessionKey(instanceId, scope);
    const session = findSession(key);
    return session ? [key, session] : null;
  }
  const all = listSessions(instanceId);
  const chatKey = getSessionKey(instanceId, CHAT);
  return (
    all.find(([, session]) => hasUserControl(session)) ??
    all.find(([key, { waiting }]) => key === chatKey && waiting > 0) ??
    all.find(([, { waiting }]) => waiting > 0) ??
    all[0] ??
    null
  );
}
