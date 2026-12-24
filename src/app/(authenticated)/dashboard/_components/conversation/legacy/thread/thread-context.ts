import type { UIMessage } from "@ai-sdk/react";
import type { ChatStatus } from "ai";
import type { RouterOutputs } from "~/clients/trpc";

type Decision = RouterOutputs["assistant"]["decideApproval"];

/** Callbacks must be stable: rows are memoised on them. */
export interface ThreadActions {
  onDecided: (decision: Decision) => void;
  onKeepGoing: () => void;
  onOpenDetails: (toolCallId: string) => void;
}

export interface ThreadContext extends ThreadActions {
  status: ChatStatus;
  lastMessage: UIMessage | undefined;
  /** The message that shows the card, per approval: the latest one that asked. */
  approvalOwners: Map<string, string>;
  isLoadingOlder: boolean;
}
