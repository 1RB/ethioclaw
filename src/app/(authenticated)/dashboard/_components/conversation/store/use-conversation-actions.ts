import type { ConversationActions } from "../contract";

function notBuilt(): never {
  throw new Error("The conversation store is not built yet");
}

const ACTIONS: ConversationActions = {
  send: notBuilt,
  resend: notBuilt,
  discard: notBuilt,
  composing: notBuilt,
  stop: notBuilt,
  edit: notBuilt,
  unsend: notBuilt,
  restore: notBuilt,
  react: notBuilt,
  retry: notBuilt,
  answer: notBuilt,
  kick: notBuilt,
  markRead: notBuilt,
  loadOlder: notBuilt,
  jumpTo: notBuilt,
};

/** The same object on every render, so it is safe in dependency lists. */
export function useConversationActions(): ConversationActions {
  return ACTIONS;
}
