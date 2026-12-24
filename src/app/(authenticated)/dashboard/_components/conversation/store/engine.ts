import { setRequestInstance } from "~/clients/trpc/request-instance";
import { conversationStore, EMPTY_CONVERSATION } from "./conversation-store";
import { ConversationEngine, type Utils } from "./conversation-engine";
import type { LostReason } from "./lost-session";

let current: ConversationEngine | null = null;

/** Starts the conversation, or goes on with it if it already runs. */
export function connectEngine(
  instanceId: string,
  utils: Utils,
): (() => void) | undefined {
  if (current && current.instanceId !== instanceId)
    return startOver("replaced");
  current ??= new ConversationEngine(instanceId, utils, startOver);
  setRequestInstance(instanceId);
  return current.connect(utils);
}

function endEngine(): void {
  current?.dispose();
  current = null;
  conversationStore.setState(EMPTY_CONVERSATION, true);
}

/**
 * For when somebody else is logged in, or nobody is. A full page load instead of
 * the router, on purpose: every cache here still holds the old account's data.
 * Until then requests keep naming the old assistant, so none reaches the new
 * one. Unsent text stays in this browser, under the assistant it was meant for.
 */
function startOver(reason: LostReason): undefined {
  endEngine();
  if (reason === "logged_out") window.location.assign("/login");
  else window.location.reload();
}

export function getEngine(): ConversationEngine {
  if (!current) throw new Error("The conversation isn't on this page");
  return current;
}

/** For leaving the conversation: whatever is still in memory goes too. */
export function forgetEngine(): void {
  endEngine();
  setRequestInstance(null);
}
