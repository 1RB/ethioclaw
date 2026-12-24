"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Chat, useChat } from "@ai-sdk/react";
import type { UIMessage } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { trpc } from "~/clients/trpc";
import type { ImageAttachment } from "./chat/composer/use-image-attachments";
import { getMessageText } from "./chat/get-message-text";
import { isBusy } from "./chat/is-busy";
import { toUIMessage } from "./chat/to-ui-message";

const RENDER_INTERVAL_MS = 50;

interface UseChatHookParams {
  history: UIMessage[];
  /** Id of a reply the server is still streaming, if any. */
  streamId: string | null;
  /** True once history and streamId were fetched for this visit, not just read from cache. */
  isSynced: boolean;
}

export function useChatHook({
  history,
  streamId,
  isSynced,
}: UseChatHookParams) {
  const utils = trpc.useUtils();
  const streamIdRef = useRef(streamId);
  streamIdRef.current = streamId;

  // History seeds the chat once, when it is created. Never pass `messages` as a
  // controlled prop to useChat - it resets internal state on every render, which
  // causes a scroll loop when combined with Virtuoso during streaming.
  const [chat] = useState(
    () =>
      new Chat<UIMessage>({
        id: "chat",
        messages: history,
        transport: new DefaultChatTransport({
          api: "/api/chat",
          // The server loads the conversation itself and only reads the newest
          // user message. Sending the rest would re-upload every image.
          prepareSendMessagesRequest: ({ messages }) => ({
            body: {
              messages: messages.filter((m) => m.role === "user").slice(-1),
            },
          }),
          prepareReconnectToStreamRequest: () => ({
            api: `/api/chat?streamId=${encodeURIComponent(streamIdRef.current ?? "")}`,
          }),
        }),
        onFinish: () => {
          void utils.trustclaw.getHistory.invalidate();
        },
      }),
  );
  const { messages, status, error, setMessages } = useChat({
    chat,
    experimental_throttle: RENDER_INTERVAL_MS,
  });

  // Messages created in this visit have local ids that differ from their ids in
  // history, so from the first one on, history may only add older messages.
  const hasLocalMessagesRef = useRef(false);
  const historyRef = useRef(history);
  historyRef.current = history;
  const idsBeforeSendRef = useRef(new Set<string>());
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [isSettled, setIsSettled] = useState(false);

  useEffect(() => {
    setMessages((current) => {
      if (!hasLocalMessagesRef.current) return history;
      const firstId = current[0]?.id;
      const olderCount = history.findIndex((m) => m.id === firstId);
      return olderCount > 0
        ? [...history.slice(0, olderCount), ...current]
        : current;
    });
  }, [history, setMessages]);

  /** Follows a reply the server is still producing. Returns whether there was one. */
  const reconnect = useCallback(async () => {
    hasLocalMessagesRef.current = true;
    setIsReconnecting(true);
    const before = chat.messages.length;
    await chat.resumeStream();
    chat.clearError();
    setIsReconnecting(false);
    if (chat.messages.length > before) return true;

    hasLocalMessagesRef.current = false;
    await utils.trustclaw.getHistory.invalidate();
    return false;
  }, [chat, utils]);

  const hasStartedRef = useRef(false);
  useEffect(() => {
    if (!isSynced || hasStartedRef.current) return;
    hasStartedRef.current = true;
    if (!streamId || hasLocalMessagesRef.current) {
      setIsSettled(true);
      return;
    }
    void reconnect().finally(() => setIsSettled(true));
  }, [isSynced, streamId, reconnect]);

  const sendMessage = useCallback(
    (text: string, images: ImageAttachment[] = []) => {
      if (isBusy(chat.status)) return;
      const trimmed = text.trim();
      const parts = [
        ...(trimmed ? [{ type: "text", text: trimmed }] : []),
        ...images.map(({ url }) => ({ type: "image", image: url })),
      ];
      if (parts.length === 0) return;
      hasLocalMessagesRef.current = true;
      idsBeforeSendRef.current = new Set(historyRef.current.map((m) => m.id));
      // The chat route takes image parts, which UIMessage has no type for.
      void chat.sendMessage({ parts: parts as UIMessage["parts"] });
    },
    [chat],
  );

  const isRetryingRef = useRef(false);

  /**
   * A dropped connection doesn't mean the work stopped, and running a request
   * twice could repeat its actions. So look for the reply before resending.
   */
  const retry = useCallback(async () => {
    if (isRetryingRef.current || isBusy(chat.status)) return;
    isRetryingRef.current = true;
    try {
      const sent = chat.messages.map((m) => m.role).lastIndexOf("user");
      const sentText =
        chat.messages[sent] && getMessageText(chat.messages[sent]);

      const [latest, active] = await Promise.all([
        utils.client.trustclaw.getHistory.query({ limit: 10 }),
        utils.client.trustclaw.getStreamingMessage.query(),
      ]);
      const recent = latest.messages.map(toUIMessage);
      const recorded = recent.map((m) => m.role).lastIndexOf("user");
      const reply = recent
        .slice(recorded + 1)
        .filter((m) => m.parts.length > 0);
      const wasRecorded =
        recent[recorded] !== undefined &&
        !idsBeforeSendRef.current.has(recent[recorded].id) &&
        getMessageText(recent[recorded]) === sentText;

      if (wasRecorded && reply.length > 0) {
        setMessages((current) => [...current.slice(0, sent + 1), ...reply]);
        chat.clearError();
        return;
      }
      if (wasRecorded && active) {
        streamIdRef.current = active.messageId;
        setMessages((current) => current.slice(0, sent + 1));
        if (await reconnect()) return;
        hasLocalMessagesRef.current = true;
      }
      idsBeforeSendRef.current = new Set(recent.map((m) => m.id));
      void chat.regenerate();
    } catch {
      // Still offline. The error and its Retry button stay in place.
    } finally {
      isRetryingRef.current = false;
    }
  }, [chat, reconnect, setMessages, utils]);

  // Appending mid-stream would make the SDK treat this as the message being
  // streamed, so hold it until the reply ends.
  const heldRef = useRef<UIMessage[]>([]);
  const flushHeld = useCallback(() => {
    if (isBusy(chat.status) || heldRef.current.length === 0) return;
    const held = heldRef.current;
    heldRef.current = [];
    setMessages((current) => [
      ...current,
      ...held.filter((h) => !current.some((m) => m.id === h.id)),
    ]);
  }, [chat, setMessages]);

  useEffect(flushHeld, [status, flushHeld]);

  const appendMessage = useCallback(
    (message: Parameters<typeof toUIMessage>[0]) => {
      heldRef.current.push(toUIMessage(message));
      flushHeld();
    },
    [flushHeld],
  );

  const stop = useCallback(() => void chat.stop(), [chat]);

  return {
    messages,
    status,
    error: status === "error" && !isReconnecting ? error : undefined,
    /** True when a prompt from another screen may be sent. */
    canSendPrompt: isSettled && !isBusy(status),
    sendMessage,
    appendMessage,
    retry,
    stop,
  };
}
