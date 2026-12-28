"use client";

import { useCallback } from "react";
import {
  showErrorToast,
  showInfoToast,
  showTrpcErrorToast,
} from "~/components/core/toast-notifications";
import { startEdit, startReply } from "../composer/composer-focus";
import type { BubbleTarget, ComposerUi, ThreadItem } from "../contract";
import { getTargetFiles } from "../files/get-target-files";
import { saveFile } from "../files/save-file";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversationActions } from "../store/use-conversation-actions";
import { getBubbleText } from "./get-bubble-text";
import type { MenuAction } from "./get-menu-actions";
import { useRemoveMessage } from "./use-remove-message";

function openSheet(
  type: NonNullable<ComposerUi["sheet"]>["type"],
  target: BubbleTarget,
) {
  useComposerUi.setState({ sheet: { type, target } });
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    showInfoToast("Copied");
  } catch {
    showErrorToast("Couldn't copy. Select the text and copy it instead.");
  }
}

/** Runs what was picked. Reply and Edit move the focus, so call it inside the tap. */
export function useMenuAction() {
  const { answer, resend, discard, retry } = useConversationActions();
  const removeMessage = useRemoveMessage();

  return useCallback(
    (action: MenuAction, message: ThreadItem, target: BubbleTarget) => {
      const { id } = message;
      switch (action) {
        case "answer":
          void answer(id).catch(showTrpcErrorToast);
          return;
        case "retry":
          void retry(id).catch(showTrpcErrorToast);
          return;
        case "resend":
          resend(id);
          return;
        case "discard":
          discard(id);
          return;
        case "reply":
          startReply(target);
          return;
        case "edit":
          startEdit(id);
          return;
        case "copy":
          void copy(getBubbleText(message, target));
          return;
        case "download":
          getTargetFiles(message, target).slice(0, 1).forEach(saveFile);
          return;
        case "text":
        case "request":
        case "versions":
        case "steps":
          openSheet(action, target);
          return;
        case "unsend":
        case "delete":
          void removeMessage(id, action);
          return;
      }
    },
    [answer, resend, discard, retry, removeMessage],
  );
}
