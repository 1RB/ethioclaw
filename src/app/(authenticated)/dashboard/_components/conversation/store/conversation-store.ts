import { createStore } from "zustand/vanilla";
import type { ConversationState } from "../contract";

export const EMPTY_CONVERSATION: ConversationState = {
  instanceId: "",
  messages: [],
  run: null,
  stopping: null,
  pending: [],
  cards: {},
  openSuggestionIds: [],
  lastReadAt: null,
  isOnline: true,
  isLoading: true,
  error: null,
  hasOlder: false,
  isLoadingOlder: false,
  hasOlderFailed: false,
};

export const conversationStore = createStore<ConversationState>(
  () => EMPTY_CONVERSATION,
);
