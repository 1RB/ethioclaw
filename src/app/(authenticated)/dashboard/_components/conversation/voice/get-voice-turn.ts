import { getBubbleText } from "../actions/get-bubble-text";
import type { ConversationState, ThreadItem } from "../contract";
import { describeFiles } from "../files/describe-files";
import { getTargetFiles } from "../files/get-target-files";

export interface VoiceTurn {
  /** Something said is still being sent or answered. */
  isBusy: boolean;
  /** Everything said back since the user's last message. Empty while busy. */
  reply: string;
  problem: string | null;
  /** The newest request of that reply that waits for a tap. */
  approvalId: string | null;
}

/** Its words, or without any the files that are in the conversation now. */
function getSpoken(message: ThreadItem): string {
  const text = getBubbleText(message, { bubbleKey: "" });
  const files = describeFiles(getTargetFiles(message, { bubbleKey: "" }));
  return text || (files && `In our conversation: ${files}.`);
}

/** What a spoken conversation needs to know of the thread. */
export function getVoiceTurn({
  messages,
  run,
  pending,
  isOnline,
}: ConversationState): VoiceTurn {
  let lastMine = messages.length - 1;
  while (lastMine >= 0 && messages[lastMine]?.role !== "user") lastMine--;
  const asked = messages[lastMine];
  const replies = messages.slice(lastMine + 1);
  const replyIds = new Set(replies.map(({ id }) => id));
  const approvalId =
    pending
      .filter(({ messageId }) => messageId !== null && replyIds.has(messageId))
      .at(-1)?.id ?? null;

  if (asked?.delivery === "failed" || asked?.delivery === "held_back") {
    return {
      isBusy: false,
      reply: "",
      problem: "That wasn't sent. Close this to try again.",
      approvalId,
    };
  }

  const isBusy =
    run !== null ||
    asked?.waiting === true ||
    asked?.delivery === "sending" ||
    asked?.delivery === "offline" ||
    replies.some(({ runStatus }) => runStatus === "running");
  const last = replies.at(-1);
  const didFail = last?.runStatus === "failed";

  return {
    isBusy,
    reply: isBusy ? "" : replies.map(getSpoken).filter(Boolean).join("\n\n"),
    problem: !isOnline
      ? "Waiting for connection"
      : !isBusy && didFail
        ? "The reply didn't finish. Close this to try again."
        : null,
    approvalId,
  };
}
