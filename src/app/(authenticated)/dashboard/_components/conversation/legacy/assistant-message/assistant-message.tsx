"use client";

import type { UIMessage } from "@ai-sdk/react";
import { isToolUIPart } from "ai";
import { ArrowRight } from "lucide-react";
import { Button } from "~/components/ui/button";
import { toLogEntry } from "../../../tool-results/tool-log-entry";
import { CopyButton } from "../copy-button";
import { getMessageText } from "../get-message-text";
import { getRunStatus } from "../get-run-status";
import type { ThreadActions } from "../thread/thread-context";
import { ActivityGroup } from "./activity-group";
import { MarkdownText } from "./markdown-text";
import { RunNote } from "./run-note";
import { segmentParts } from "./segment-parts";
import { ThinkingIndicator } from "./thinking-indicator";
import { ToolAttachment } from "./tool-attachment";

/** decideApproval records the approved call under this id prefix. */
const APPROVED_CALL_PREFIX = "approval-";

function isApprovedOutcome(message: UIMessage): boolean {
  return message.parts.some(
    (part) =>
      isToolUIPart(part) &&
      part.toolCallId.startsWith(APPROVED_CALL_PREFIX) &&
      toLogEntry(part, false).status === "complete",
  );
}

interface AssistantMessageProps extends ThreadActions {
  message: UIMessage;
  isLive: boolean;
  isLast: boolean;
  hiddenApprovals: string;
}

export function AssistantMessage({
  message,
  isLive,
  isLast,
  hiddenApprovals,
  onDecided,
  onKeepGoing,
  onOpenDetails,
}: AssistantMessageProps) {
  const segments = segmentParts(message.parts);
  const hidden = hiddenApprovals.split(",");
  const text = getMessageText(message);
  const runStatus = getRunStatus(message);
  const isRunning = isLive || runStatus === "running";

  const last = segments[segments.length - 1];
  const isBetweenSteps =
    isLive &&
    (last === undefined ||
      (last.kind === "tools" &&
        last.parts.every((p) => toLogEntry(p, true).status !== "executing")));

  return (
    <div className="group space-y-3">
      {segments.map((segment, i) =>
        segment.kind === "text" ? (
          <MarkdownText key={i} text={segment.text} />
        ) : (
          <div key={i} className="space-y-3">
            <ActivityGroup
              entries={segment.parts.map((part) => toLogEntry(part, isRunning))}
              onOpenDetails={onOpenDetails}
            />
            {segment.parts.map((part) => (
              <ToolAttachment
                key={part.toolCallId}
                part={part}
                hiddenApprovals={hidden}
                onDecided={onDecided}
              />
            ))}
          </div>
        ),
      )}

      {isBetweenSteps && <ThinkingIndicator />}
      {!isLive && <RunNote status={runStatus} />}

      {!isLive && isLast && isApprovedOutcome(message) && (
        <Button
          type="button"
          variant="outline"
          className="flex h-11 md:h-9"
          onClick={onKeepGoing}
        >
          Keep going
          <ArrowRight />
        </Button>
      )}

      {/* Holds its space while streaming so the thread doesn't jump at the end */}
      {text && (
        <CopyButton
          text={text}
          label="Copy reply"
          className={
            isLive
              ? "invisible -ml-2"
              : "-ml-2 transition-opacity focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
          }
        />
      )}
    </div>
  );
}
