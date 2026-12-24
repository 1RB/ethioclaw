import type { Approval } from "~/generated/prisma/client";
import { getApprovalState } from "../../../assistant/get-approval-state";
import type { ReplyRecord } from "../../../conversation/thread-message";
import { plainRecordSchema } from "../context/build-context";
import type { StoredPart, StoredToolPart } from "../stored-content.schema";
import { UNSETTLED_DETAIL } from "../tools/delegate-calls";
import { delegateRecord } from "../tools/delegate.schema";
import { getCallOutcomes, type CallOutcome } from "./get-call-outcomes";

export type RecordApproval = Pick<
  Approval,
  "id" | "toolName" | "input" | "status" | "error" | "expiresAt" | "decidedAt"
>;

interface ReplyRecordInput {
  parts: StoredPart[];
  /** Calls of crew members that are still working for this reply. */
  crewParts: StoredPart[];
  approvals: Map<string, RecordApproval>;
}

function getRequestOutcomes(approval: RecordApproval): CallOutcome[] {
  const input = plainRecordSchema.catch({}).parse(approval.input);
  const state = getApprovalState(approval);
  switch (state) {
    case "approved":
      return getCallOutcomes(approval.toolName, input, {});
    case "executing":
    case "interrupted":
      return getCallOutcomes(approval.toolName, input, null);
    case "failed": {
      // Several actions in one request can end differently, which only the
      // error says.
      const outcomes = getCallOutcomes(approval.toolName, input, {
        successful: false,
        error: approval.error ?? "It didn't go through",
      });
      return outcomes.length === 1
        ? outcomes
        : [{ kind: "failed", text: approval.error ?? "It didn't go through" }];
    }
    default:
      return [];
  }
}

/** What one reply changed, in words, from stored results only. */
export function getReplyRecord({
  parts,
  crewParts,
  approvals,
}: ReplyRecordInput): ReplyRecord {
  const record: ReplyRecord = {
    done: [],
    failed: [],
    uncertain: [],
    skipped: 0,
  };
  const seen = new Set<string>();

  const add = (
    toolCallId: string,
    approvalId: string | null,
    outcomes: CallOutcome[],
  ) => {
    for (const { kind, text } of outcomes) {
      record[kind].push({ text, toolCallId, approvalId });
    }
  };
  const addRequest = (toolCallId: string, approvalId: string) => {
    const approval = approvals.get(approvalId);
    if (!approval || seen.has(approvalId)) return;
    seen.add(approvalId);
    add(toolCallId, approvalId, getRequestOutcomes(approval));
  };
  const addCall = (part: StoredToolPart, toolCallId: string) => {
    const { toolName, effect, state, input, output } = part;
    if (effect === "read") return;
    if (effect === "skipped") {
      record.skipped++;
      return;
    }
    if (typeof output.approvalId === "string") {
      addRequest(toolCallId, output.approvalId);
      return;
    }
    if (effect === "held") return;
    add(
      toolCallId,
      null,
      getCallOutcomes(
        toolName,
        input,
        state === "output-available" ? output : null,
      ),
    );
  };

  const tools = parts.filter((part) => part.type === "dynamic-tool");
  for (const part of tools) {
    if (part.toolName !== "delegate") {
      addCall(part, part.toolCallId);
      continue;
    }
    const crew = delegateRecord.safeParse(part.output);
    if (!crew.success) continue;
    for (const call of crew.data.calls) {
      const { title, detail, effect, outcome, approvalId } = call;
      if (approvalId) addRequest(part.toolCallId, approvalId);
      else if (effect === "skipped") record.skipped++;
      else if (effect === "change" || effect === undefined) {
        const isUncertain = detail === UNSETTLED_DETAIL;
        add(part.toolCallId, null, [
          { kind: isUncertain ? "uncertain" : outcome, text: title },
        ]);
      }
    }
  }

  const working = [...tools]
    .reverse()
    .find(
      ({ toolName, state }) =>
        toolName === "delegate" && state === "input-available",
    );
  // Once the member has reported, the same calls are listed there.
  if (working) {
    for (const part of crewParts) {
      if (part.type === "dynamic-tool") addCall(part, working.toolCallId);
    }
  }
  return record;
}
