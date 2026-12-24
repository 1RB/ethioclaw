import { conversationStore, EMPTY_CONVERSATION } from "./conversation-store";
import { ConversationEngine, type Utils } from "./conversation-engine";

let current: ConversationEngine | null = null;

/** Starts the conversation, or goes on with it if it already runs. */
export function connectEngine(instanceId: string, utils: Utils): () => void {
  if (current?.instanceId !== instanceId) {
    current?.dispose();
    current = new ConversationEngine(instanceId, utils);
  }
  return current.connect(utils);
}

export function getEngine(): ConversationEngine {
  if (!current) throw new Error("The conversation isn't on this page");
  return current;
}

/** For logging out: whatever is still in memory goes too. */
export function forgetEngine(): void {
  current?.dispose();
  current = null;
  conversationStore.setState(EMPTY_CONVERSATION, true);
}
