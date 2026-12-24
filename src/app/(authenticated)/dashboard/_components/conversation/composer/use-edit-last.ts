"use client";

import { canEdit } from "../actions/get-menu-actions";
import { useConversation } from "../store/use-conversation";
import { startEdit } from "./composer-focus";

/** Up in an empty field edits the newest message that still can be. */
export function useEditLast(): () => boolean {
  const lastId = useConversation(({ messages }) => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message?.role === "user" && !message.unsent) return message.id;
    }
    return null;
  });
  const last = useConversation(({ messages }) =>
    messages.find(({ id }) => id === lastId),
  );
  return () => {
    if (!last || !canEdit(last, new Date())) return false;
    startEdit(last.id);
    return true;
  };
}
