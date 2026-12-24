import type { ConversationState } from "../contract";

const EMPTY: ConversationState = {
  instanceId: "",
  messages: [],
  run: null,
  pending: [],
  cards: {},
  openSuggestionIds: [],
  lastReadAt: null,
  isOnline: true,
  isLoading: true,
  error: null,
  hasOlder: false,
  isLoadingOlder: false,
};

/**
 * Reads the conversation. Select as little as possible: the state changes on
 * every bit of streamed text.
 */
export function useConversation<T>(
  selector: (state: ConversationState) => T,
): T {
  return selector(EMPTY);
}
