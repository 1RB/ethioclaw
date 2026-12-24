"use client";

import { useCallback, useState } from "react";
import type { UIMessage } from "@ai-sdk/react";
import type { RouterOutputs } from "~/clients/trpc";
import { useChatHook } from "../use-chat-hook";
import { ChatEmptyState } from "./chat-empty-state";
import { ChatError } from "./chat-error";
import { Composer } from "./composer/composer";
import { useImageAttachments } from "./composer/use-image-attachments";
import { useImageDrop } from "./composer/use-image-drop";
import { getApprovalIds } from "./get-approval-ids";
import { getClosingText } from "./get-message-text";
import { isBusy } from "./is-busy";
import { ChatThread } from "./thread/chat-thread";
import { ToolDetailsSheet } from "./tool-details/tool-details-sheet";
import { usePendingPrompt } from "./use-pending-prompt";
import { VoiceMode } from "./voice/voice-mode";

interface ChatViewProps {
  history: UIMessage[];
  streamId: string | null;
  isSynced: boolean;
  onLoadOlder: () => void;
  isLoadingOlder: boolean;
}

export function ChatView({
  history,
  streamId,
  isSynced,
  onLoadOlder,
  isLoadingOlder,
}: ChatViewProps) {
  const {
    messages,
    status,
    error,
    canSendPrompt,
    sendMessage,
    appendMessage,
    retry,
    stop,
  } = useChatHook({ history, streamId, isSynced });
  usePendingPrompt(canSendPrompt, sendMessage);

  const attachments = useImageAttachments();
  const { isDragging, dropProps } = useImageDrop(attachments.addFiles);

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const handleDecided = useCallback(
    ({ message }: RouterOutputs["assistant"]["decideApproval"]) =>
      appendMessage(message),
    [appendMessage],
  );
  const handleKeepGoing = useCallback(
    () => sendMessage("I approved that. Keep going."),
    [sendMessage],
  );
  const handleOpenDetails = useCallback((toolCallId: string) => {
    setDetailsId(toolCallId);
    setDetailsOpen(true);
  }, []);

  const busy = isBusy(status);
  const lastMessage = messages[messages.length - 1];
  const lastReply = lastMessage?.role === "assistant" ? lastMessage : undefined;

  return (
    <div
      className="relative flex h-full flex-col overflow-hidden"
      {...dropProps}
    >
      <h1 className="sr-only">Chat</h1>
      <p role="status" className="sr-only">
        {busy ? "Working on it" : lastReply ? "Reply finished" : ""}
      </p>

      <div className="min-h-0 flex-1">
        {messages.length === 0 && !busy ? (
          <ChatEmptyState onSend={sendMessage} />
        ) : (
          <ChatThread
            messages={messages}
            status={status}
            onLoadOlder={onLoadOlder}
            isLoadingOlder={isLoadingOlder}
            onDecided={handleDecided}
            onKeepGoing={handleKeepGoing}
            onOpenDetails={handleOpenDetails}
          />
        )}
      </div>

      {error && <ChatError error={error} onRetry={retry} />}
      <Composer
        busy={busy}
        attachments={attachments}
        onSend={sendMessage}
        onStop={stop}
        onOpenVoice={() => setVoiceOpen(true)}
      />

      {isDragging && (
        <div className="bg-background/90 border-input pointer-events-none absolute inset-2 z-20 flex items-center justify-center rounded-2xl border-2 border-dashed text-base font-medium">
          Drop images to attach them
        </div>
      )}

      <ToolDetailsSheet
        messages={messages}
        toolCallId={detailsId}
        isBusy={busy}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />
      {voiceOpen && (
        <VoiceMode
          status={status}
          reply={lastReply && !busy ? getClosingText(lastReply) : ""}
          hasApproval={
            lastReply !== undefined && getApprovalIds(lastReply).length > 0
          }
          onSend={sendMessage}
          onStop={stop}
          onClose={() => setVoiceOpen(false)}
        />
      )}
    </div>
  );
}
