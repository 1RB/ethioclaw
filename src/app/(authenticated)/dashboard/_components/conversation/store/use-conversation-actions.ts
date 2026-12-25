import type { ConversationActions } from "../contract";
import { useComposerUi } from "./use-composer-ui";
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
  kick: (options) => getEngine().kick(options),
  startDeciding: (id) => getEngine().startDeciding(id),
  endDeciding: (id, status) => getEngine().endDeciding(id, status),
  markRead: (messageId) => getEngine().markRead(messageId),
  loadOlder: () => getEngine().loadOlder(),
  jumpTo: (target) => {
    // What it leads to would be out of focus. The words stay in the field
    if (useComposerUi.getState().mode.type === "reply") {
      useComposerUi.setState({ mode: { type: "new" } });
    }
    return getEngine().jumpTo(target);
  },
};

/** The same object on every render, so it is safe in dependency lists. */
export function useConversationActions(): ConversationActions {
  return ACTIONS;
}
