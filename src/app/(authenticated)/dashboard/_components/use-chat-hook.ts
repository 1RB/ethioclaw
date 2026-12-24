"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Chat, useChat } from "@ai-sdk/react";
import type { UIMessage } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import type { ImageAttachment } from "./chat/composer/use-image-attachments";
import { getRunStatus } from "./chat/get-run-status";
import { isBusy } from "./chat/is-busy";
import { SendRefusedError } from "./chat/send-refused-error";
import { toUIMessage } from "./chat/to-ui-message";

const RENDER_INTERVAL_MS = 50;
const KEEP_GOING = "That broke off. Keep going from where you stopped.";

type StreamingRun = NonNullable<
  RouterOutputs["trustclaw"]["getStreamingMessage"]
>;

interface Delivery {
  /** The server has the message. After a failure, a retry can still get here. */
  onAccepted?: () => void;
  onFailed?: () => void;
}

interface UseChatHookParams {
  history: UIMessage[];
  /** The reply the server is still streaming, if any. */
  run: StreamingRun | null;
  /** True once history and run were fetched for this visit, not just read from cache. */
  isSynced: boolean;
}

export function useChatHook({ history, run, isSynced }: UseChatHookParams) {
  const utils = trpc.useUtils();
  const { mutateAsync: stopRun } = trpc.trustclaw.stopRun.useMutation({
    onError: trpcToastOnError,
  });
  /** The run whose reply is coming in now. */
  const streamIdRef = useRef<string | null>(null);
  const resumeAbortRef = useRef<AbortController | null>(null);
  const deliveryRef = useRef<Delivery>({});

  const confirmDelivery = useCallback(() => {
    const { onAccepted } = deliveryRef.current;
    deliveryRef.current = {};
    onAccepted?.();
  }, []);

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
          fetch: async (input, init) => {
            const isSending = init?.method === "POST";
            const response = await fetch(input, {
              ...init,
              // The SDK gives a resumed stream no signal, so Stop couldn't end it.
              signal: isSending ? init.signal : resumeAbortRef.current?.signal,
            });
            if (response.status === 409) {
              throw new SendRefusedError(await response.text());
            }
            if (isSending && response.ok) {
              streamIdRef.current = response.headers.get("X-Stream-Id");
              confirmDelivery();
            }
            return response;
          },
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
        onError: () => deliveryRef.current.onFailed?.(),
        onFinish: ({ isAbort, message }) => {
          streamIdRef.current = null;
          if (isAbort) {
            chat.messages = chat.messages.map((m) =>
              m.id === message.id
                ? { ...m, metadata: { runStatus: "stopped" } }
                : m,
            );
          }
          void utils.trustclaw.getHistory.invalidate();
        },
      }),
  );
  const { messages, status, error, setMessages } = useChat({
    chat,
    experimental_throttle: RENDER_INTERVAL_MS,
  });

  // A reply made in this visit is laid out as it streamed in, which history
  // doesn't match, so from the first one on, history may only add older messages.
  const hasLocalMessagesRef = useRef(false);
  const historyRef = useRef(history);
  historyRef.current = history;
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [isSettled, setIsSettled] = useState(false);
  /** Set when a retry finds the run going on where it can't be followed. */
  const [isStillRunning, setIsStillRunning] = useState(false);

  useEffect(() => {
    setMessages((current) => {
      if (!hasLocalMessagesRef.current) return history;
      const firstId = current[0]?.id;
      const olderCount = history.findIndex((m) => m.id === firstId);
      const older = history.slice(0, Math.max(0, olderCount));
      // Replies that run elsewhere, such as from Telegram, still move on. Only
      // those carry a "running" status, never the one streaming in here.
      let hasChanged = older.length > 0;
      const updated = current.map((message) => {
        if (getRunStatus(message) !== "running") return message;
        const newer = history.find((m) => m.id === message.id) ?? message;
        hasChanged ||= newer !== message;
        return newer;
      });
      return hasChanged ? [...older, ...updated] : current;
    });
  }, [history, setMessages]);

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

  /** Follows a reply the server is still producing. Returns whether it could. */
  const reconnect = useCallback(
    async ({ streamId, messageId }: StreamingRun) => {
      const before = chat.messages;
      const wasLocal = hasLocalMessagesRef.current;
      hasLocalMessagesRef.current = true;
      streamIdRef.current = streamId;
      resumeAbortRef.current = new AbortController();
      setIsReconnecting(true);

      // The stream replays the reply from its start, so what was saved of it
      // has to go. Messages after it wait: the SDK would write into the last one.
      const saved = before.findIndex((m) => m.id === messageId);
      const end =
        saved === -1
          ? before.map((m) => m.role).lastIndexOf("user") + 1
          : saved;
      heldRef.current.push(
        ...before.slice(end).filter((m) => m.id !== messageId),
      );
      setMessages(before.slice(0, end));

      await chat.resumeStream();
      setIsReconnecting(false);
      // A connection that dropped partway leaves its error, and with it Retry.
      if (chat.messages.some((m) => m.id === messageId)) return true;

      chat.clearError();
      hasLocalMessagesRef.current = wasLocal;
      const restored = wasLocal ? before : historyRef.current;
      setMessages((current) => [
        ...restored,
        ...current.filter((m) => !restored.some((r) => r.id === m.id)),
      ]);
      await utils.trustclaw.getHistory.invalidate();
      return false;
    },
    [chat, setMessages, utils],
  );

  const hasStartedRef = useRef(false);
  useEffect(() => {
    if (!isSynced || hasStartedRef.current) return;
    hasStartedRef.current = true;
    if (!run || hasLocalMessagesRef.current) {
      setIsSettled(true);
      return;
    }
    void reconnect(run).finally(() => setIsSettled(true));
  }, [isSynced, run, reconnect]);

  const post = useCallback(
    (text: string, images: ImageAttachment[], delivery: Delivery): boolean => {
      if (isBusy(chat.status)) return false;
      const trimmed = text.trim();
      const parts = [
        ...(trimmed ? [{ type: "text", text: trimmed }] : []),
        ...images.map(({ url }) => ({ type: "image", image: url })),
      ];
      if (parts.length === 0) return false;
      hasLocalMessagesRef.current = true;
      deliveryRef.current = delivery;
      setIsStillRunning(false);
      // The chat route takes image parts, which UIMessage has no type for.
      void chat.sendMessage({ parts: parts as UIMessage["parts"] });
      return true;
    },
    [chat],
  );

  /** Set while a retry is under way. Stop sets `isCancelled` on it. */
  const retryRef = useRef<{ isCancelled: boolean } | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  /** Returns false when nothing was sent. */
  const sendMessage = useCallback(
    (
      text: string,
      images: ImageAttachment[] = [],
      delivery: Delivery = {},
    ): boolean =>
      retryRef.current === null && post(text, images, delivery),
    [post],
  );

  /**
   * A dropped connection doesn't mean the work stopped, and running a request
   * twice could repeat its actions. So what is recorded decides what happens.
   */
  const retry = useCallback(async () => {
    if (retryRef.current || isBusy(chat.status)) return;
    const attempt = { isCancelled: false };
    retryRef.current = attempt;
    setIsRetrying(true);
    try {
      const sent = chat.messages.filter((m) => m.role === "user").pop();
      if (!sent) {
        chat.clearError();
        hasLocalMessagesRef.current = false;
        await utils.trustclaw.getHistory.invalidate();
        return;
      }
      const getReply = () =>
        utils.client.trustclaw.getReply.query({ userMessageId: sent.id });

      let reply = await getReply();
      if (reply) confirmDelivery();
      if (attempt.isCancelled) return;
      if (reply?.run) {
        setIsStillRunning(false);
        if ((await reconnect(reply.run)) || attempt.isCancelled) return;
        reply = await getReply();
        // Stop must never end in a new run.
        if (attempt.isCancelled) return;
      }
      const runStatus = reply?.message.runStatus;
      setIsStillRunning(runStatus === "running");
      if (runStatus === "running") return;

      hasLocalMessagesRef.current = true;
      const saved = reply && toUIMessage(reply.message);
      if (!saved || (runStatus !== "complete" && saved.parts.length === 0)) {
        void chat.regenerate({ messageId: sent.id });
        return;
      }
      setMessages((current) => {
        const end = current.findIndex((m) => m.id === sent.id) + 1;
        return [...current.slice(0, end), saved];
      });
      chat.clearError();
      if (runStatus !== "complete") post(KEEP_GOING, [], {});
    } catch {
      // Still offline. The error and its Retry button stay in place.
    } finally {
      retryRef.current = null;
      setIsRetrying(false);
    }
  }, [chat, confirmDelivery, post, reconnect, setMessages, utils]);

  const stop = useCallback(() => {
    const streamId = streamIdRef.current;
    if (retryRef.current) retryRef.current.isCancelled = true;
    void chat.stop();
    resumeAbortRef.current?.abort();
    // The request that started the run may belong to an earlier visit.
    if (streamId) {
      stopRun({ streamId }).catch(() => {
        // trpcToastOnError already told the user
      });
    }
  }, [chat, stopRun]);

  const busy = isBusy(status) || isRetrying;
  const isFree = isSettled && !busy;
  return {
    messages,
    status,
    busy,
    error: status === "error" && !isReconnecting ? error : undefined,
    isStillRunning,
    /** True when a prompt from another screen may be sent by itself. */
    canSendPrompt: isFree && status !== "error" && !isStillRunning,
    /** True when prompts wait for the user to deal with an error first. */
    isPaused: isFree && (status === "error" || isStillRunning),
    sendMessage,
    appendMessage,
    retry,
    stop,
  };
}
