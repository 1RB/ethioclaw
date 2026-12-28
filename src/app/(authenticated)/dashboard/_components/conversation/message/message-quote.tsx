"use client";

import { stripMarkdown } from "~/server/api/routers/conversation/strip-markdown";
import type { ThreadQuote } from "~/server/api/routers/conversation/thread-message";
import { cn } from "~/lib/utils";
import { describeFiles } from "../files/describe-files";
import { FileThumb } from "../files/file-thumb";
import { getQuotedFiles } from "../files/get-quoted-files";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";

const BUBBLE =
  "bg-background border-input text-muted-foreground text-detail block min-w-0 rounded-[1.0625rem] border px-3 py-1.5 text-left";

/**
 * What a message replies to: a small bubble of its own above it, and a line from
 * one to the other. A tap goes there.
 */
export function MessageQuote({ quote }: { quote: ThreadQuote }) {
  const { jumpTo } = useConversationActions();
  const { id, bubbleKey, approvalId, role, excerpt, deleted } = quote;
  const message = useConversation(({ messages }) =>
    messages.find((item) => item.id === id),
  );
  const files = message ? getQuotedFiles(message, quote) : [];
  const [file] = files;
  const text = file
    ? describeFiles(files)
    : role === "assistant"
      ? stripMarkdown(excerpt)
      : excerpt;

  return (
    <div data-quote className="relative mb-1 flex max-w-full pr-7">
      {deleted ? (
        <p className={`${BUBBLE} truncate italic`}>Message deleted</p>
      ) : (
        <button
          type="button"
          onClick={() =>
            void jumpTo({
              messageId: id,
              bubbleKey,
              approvalId: approvalId ?? undefined,
              fileId:
                role === "assistant" && file?.type === "file"
                  ? file.fileId
                  : undefined,
            })
          }
          className={cn(
            BUBBLE,
            "focus-visible:ring-ring relative outline-none after:absolute after:-inset-x-2 after:-inset-y-1.5 focus-visible:ring-2",
            file && "flex items-center gap-2 pl-1.5",
          )}
        >
          <span className="sr-only">In reply to: </span>
          {file && (
            <FileThumb file={file} className="size-8 rounded-[0.6875rem]" />
          )}
          <span className="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">
            {text || "Photo"}
          </span>
        </button>
      )}
      <span
        aria-hidden
        className="border-input absolute top-1/2 right-3 -bottom-1 w-4 rounded-tr-[0.875rem] border-t-[1.5px] border-r-[1.5px]"
      />
    </div>
  );
}
