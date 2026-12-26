import type { ConversationActions } from "../contract";
import { getEngine } from "./engine";

const ACTIONS: ConversationActions = {
  send: (message) => getEngine().send(message),
  resend: (id) => getEngine().resend(id),
  discard: (id) => getEngine().discard(id),
  composing: () => getEngine().composing(),
  stop: () => getEngine().stop(),
  edit: (id, text) => getEngine().edit(id, text),
  unsend: (id) => getEngine().unsend(id),
  restore: (id) => getEngine().restore(id),
  react: (target, emoji) => getEngine().react(target, emoji),
  retry: (replyId) => getEngine().retry(replyId),
  answer: (id) => getEngine().answer(id),
  kick: () => getEngine().kick(),
  markRead: (messageId) => getEngine().markRead(messageId),
  loadOlder: () => getEngine().loadOlder(),
  jumpTo: (target) => getEngine().jumpTo(target),
};

/** The same object on every render, so it is safe in dependency lists. */
export function useConversationActions(): ConversationActions {
  return ACTIONS;
}
