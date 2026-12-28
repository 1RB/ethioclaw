import { useEffect, useRef } from "react";
import { z } from "zod";
import { canReplyTo } from "../actions/can-respond";
import { LOCAL_KEY_PREFIX, type ComposerUi } from "../contract";
import { conversationStore } from "../store/conversation-store";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversation } from "../store/use-conversation";

const savedTarget = z.object({
  messageId: z.string(),
  bubbleKey: z.string(),
  approvalId: z.string().optional(),
  fileId: z.string().optional(),
});

interface SavedReply {
  instanceId: string;
  mode: ComposerUi["mode"];
  draft: string;
  /** Whether anything was kept that could answer it. */
  hasContent: () => boolean;
}

/** Keeps what an unfinished reply answers for as long as its text. */
export function useSavedReply({
  instanceId,
  mode,
  draft,
  hasContent,
}: SavedReply) {
  const hasContentRef = useRef(hasContent);
  hasContentRef.current = hasContent;
  const isReady = useConversation(
    ({ isLoading, error }) => instanceId !== "" && !isLoading && !error,
  );
  const isRestoredRef = useRef(false);
  const key = `${LOCAL_KEY_PREFIX}reply:${instanceId}`;

  useEffect(() => {
    if (!isReady || isRestoredRef.current) return;
    isRestoredRef.current = true;
    try {
      const saved = localStorage.getItem(key);
      if (!saved || useComposerUi.getState().mode.type !== "new") return;
      const target = savedTarget.parse(JSON.parse(saved));
      const message = conversationStore
        .getState()
        .messages.find(({ id }) => id === target.messageId);
      if (hasContentRef.current() && message && canReplyTo(message)) {
        useComposerUi.setState({
          mode: { type: "reply", target, isPeeking: true },
        });
      } else localStorage.removeItem(key);
    } catch {
      // Without storage, or with something else in it, it is a new message
    }
  }, [isReady, key]);

  // With every draft, since another tab may have left a reply beside its own
  useEffect(() => {
    if (!instanceId) return;
    try {
      if (mode.type === "reply") {
        localStorage.setItem(key, JSON.stringify(mode.target));
      } else if (isRestoredRef.current) localStorage.removeItem(key);
    } catch {
      // Full or blocked. It is still known until the page is closed
    }
  }, [instanceId, key, mode, draft]);
}
