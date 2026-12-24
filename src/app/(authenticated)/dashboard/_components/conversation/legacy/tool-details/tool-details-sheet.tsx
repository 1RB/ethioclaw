"use client";

import { useMemo } from "react";
import type { UIMessage } from "@ai-sdk/react";
import { isToolUIPart } from "ai";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet";
import { getMultiExecInfo } from "../../../tool-results/multi-exec/schema";
import { toLogEntry } from "../../../tool-results/tool-log-entry";
import { describeSlug } from "~/server/api/routers/trustclaw/agent/approvals/describe-slug";
import { getRunStatus } from "../get-run-status";
import { describeStep } from "../assistant-message/describe-step";
import { MarkdownText } from "../assistant-message/markdown-text";
import { getToolDetails } from "./get-details";
import { ToolDetailsSection } from "./tool-details-section";

const CALL_STATUS = {
  success: "Done",
  error: "Didn't work",
  pending: "Not finished",
} as const;

interface ToolDetailsSheetProps {
  messages: UIMessage[];
  toolCallId: string | null;
  isBusy: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ToolDetailsSheet({
  messages,
  toolCallId,
  isBusy,
  open,
  onOpenChange,
}: ToolDetailsSheetProps) {
  const entry = useMemo(() => {
    if (!open || !toolCallId) return null;
    const last = messages[messages.length - 1];
    for (const message of messages) {
      const part = message.parts
        .filter(isToolUIPart)
        .find((p) => p.toolCallId === toolCallId);
      if (!part) continue;
      return toLogEntry(
        part,
        (isBusy && message === last) || getRunStatus(message) === "running",
      );
    }
    return null;
  }, [messages, toolCallId, isBusy, open]);

  const step = entry && describeStep(entry);
  const details = entry && getToolDetails(entry);
  const calls =
    entry && entry.status !== "held" ? getMultiExecInfo(entry)?.tools : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        <SheetHeader className="border-border border-b pr-12">
          <SheetTitle className="break-words">
            {step?.title ?? "Details"}
          </SheetTitle>
          <SheetDescription className="break-words">
            {step?.detail ?? "What was sent and what came back"}
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
          {entry?.error && (
            <p className="text-destructive text-sm break-words">
              {entry.error}
            </p>
          )}
          {calls && calls.length > 1 && (
            <ul className="divide-border divide-y text-sm">
              {calls.map((call, i) => (
                <li key={i} className="py-2">
                  <div className="flex justify-between gap-4">
                    <span className="min-w-0 break-words">
                      {describeSlug(call.slug)}
                    </span>
                    <span className="text-muted-foreground shrink-0">
                      {CALL_STATUS[call.status]}
                    </span>
                  </div>
                  {call.error && (
                    <p className="text-destructive mt-1 break-words">
                      {call.error}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {details?.report && <MarkdownText text={details.report} />}
          {details?.sections.map(({ title, value }) => (
            <ToolDetailsSection key={title} title={title} value={value} />
          ))}
          {entry?.status === "executing" && (
            <p className="text-muted-foreground text-sm">
              Still running. The result will appear here.
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
