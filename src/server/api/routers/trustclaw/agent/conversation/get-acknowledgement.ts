import type { StepResult, ToolSet } from "ai";
import type { StoredPart } from "../stored-content.schema";
import { acknowledgeSchema } from "../tools/acknowledge.schema";
import { toEmoji } from "../tools/to-emoji";
import { hasReacted } from "./has-reacted";
import { getReplyRecord } from "./get-reply-record";

export type Acknowledgement = { reaction: string | null };

/**
 * Whether the last step ends the turn without text, decided from what really
 * happened. A tick never stands beside a failure, and a turn in which something
 * failed or was skipped has to be answered in words. Null means it goes on.
 */
export function getAcknowledgement(
  steps: StepResult<ToolSet>[],
  parts: StoredPart[],
  hasApprovedChange: boolean,
): Acknowledgement | null {
  const calls = steps.at(-1)?.toolCalls ?? [];
  const [call] = calls;
  if (calls.length !== 1 || call?.toolName !== "acknowledge") return null;
  const input = acknowledgeSchema.safeParse(call.input);
  if (!input.success) return null;

  const wanted = input.data.reaction;
  const reaction = wanted === undefined ? null : toEmoji(wanted);
  if (wanted !== undefined && !reaction) return null;
  const record = getReplyRecord({ parts, crewParts: [], approvals: new Map() });
  const isClean =
    record.failed.length === 0 &&
    record.uncertain.length === 0 &&
    record.skipped === 0;
  if (!isClean) return null;

  const isHeld = parts.some(
    (part) =>
      part.type === "dynamic-tool" &&
      (part.effect === "held" ||
        (part.toolName === "delegate" && "waitingForApproval" in part.output)),
  );
  // The card says all there is to say.
  if (isHeld) return reaction ? null : { reaction: null };

  const hasChanged = record.done.length > 0 || hasApprovedChange;
  if (reaction === "✅" && !hasChanged) return null;
  const hasSign =
    hasReacted(parts) ||
    parts.some((part) => part.type === "text" && part.text);
  // Without any sign the user couldn't tell that it was read.
  return { reaction: reaction ?? (hasSign ? null : "👍") };
}
