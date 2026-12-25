"use client";

import { notifyManager } from "@tanstack/react-query";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import type { ApprovalEdit } from "~/server/api/routers/assistant/decideApproval.schema";
import { conversationStore } from "../conversation/store/conversation-store";
import { useCardDrafts } from "../conversation/store/use-card-drafts";
import { useConversationActions } from "../conversation/store/use-conversation-actions";
import { drawDecided } from "./draw-decided";

export type Decision = RouterOutputs["assistant"]["decideApproval"];

interface DecideOptions {
  approval: RouterOutputs["assistant"]["getApproval"];
  onDecided?: (decision: Decision) => void;
}

/** Whether the assistant will go on once this one ran: its reply has no other that waits. */
function isLastOfReply(id: string, messageId: string | null): boolean {
  return !conversationStore
    .getState()
    .pending.some((card) => card.id !== id && card.messageId === messageId);
}

export function useDecideApproval({ approval, onDecided }: DecideOptions) {
  const { id, inputHash, messageId } = approval;
  const utils = trpc.useUtils();
  const { kick } = useConversationActions();
  const mutation = trpc.assistant.decideApproval.useMutation({
    onError: (error) => {
      trpcToastOnError(error);
      kick();
    },
    onSuccess: (decision, { edits }) => {
      // The card changes now, and the place for what follows is there with it.
      // So the thread moves once, not again for each answer that comes in.
      const decided = drawDecided(approval, decision, edits ?? []);
      const willGoOn =
        decision.status !== "denied" &&
        messageId !== null &&
        isLastOfReply(id, messageId);
      if (decided) void utils.assistant.getApproval.cancel({ id });
      // Queries tell the page a moment later than a store does. In one batch
      // nothing is painted in between.
      notifyManager.batch(() => {
        if (decided) utils.assistant.getApproval.setData({ id }, decided);
        notifyManager.schedule(() => {
          kick({ willGoOn });
          useCardDrafts.getState().clearDraft(id);
          onDecided?.(decision);
        });
      });
    },
    onSettled: () =>
      Promise.all([
        utils.assistant.getApproval.invalidate({ id }),
        utils.assistant.listApprovals.invalidate(),
        utils.assistant.getActivity.invalidate(),
      ]),
  });

  const decide = (decision: "approve" | "deny", edits: ApprovalEdit[]) =>
    mutation.mutate({
      id,
      decision,
      // Names the request as it was shown, so nothing else can run
      expectedHash: inputHash,
      ...(decision === "approve" && edits.length > 0 && { edits }),
    });

  return {
    decide,
    deciding: mutation.isPending ? mutation.variables.decision : null,
  };
}
