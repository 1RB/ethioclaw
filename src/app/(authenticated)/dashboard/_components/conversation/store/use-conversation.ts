import { useStore } from "zustand";
import type { ConversationState } from "../contract";
import { conversationStore } from "./conversation-store";

/**
 * Reads the conversation. Select as little as possible: the state changes on
 * every bit of streamed text.
 */
export function useConversation<T>(
  selector: (state: ConversationState) => T,
): T {
  return useStore(conversationStore, selector);
}
