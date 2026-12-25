"use client";

import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import type { ApprovalEdit } from "~/server/api/routers/assistant/decideApproval.schema";
import { useCardDrafts } from "../conversation/store/use-card-drafts";
import { useConversationActions } from "../conversation/store/use-conversation-actions";

export type Decision = RouterOutputs["assistant"]["decideApproval"];

interface DecideOptions {
  id: string;
  /** Names the request as it was shown, so nothing else can run. */
  inputHash: string;
  onDecided?: (decision: Decision) => void;
}

export function useDecideApproval({ id, inputHash, onDecided }: DecideOptions) {
  const utils = trpc.useUtils();
  const { kick } = useConversationActions();
  const mutation = trpc.assistant.decideApproval.useMutation({
    onError: trpcToastOnError,
    onSuccess: onDecided,
    onSettled: async () => {
      // The assistant may carry on now
      kick();
      await Promise.all([
        utils.assistant.getApproval.invalidate({ id }),
        utils.assistant.listApprovals.invalidate(),
        utils.assistant.getActivity.invalidate(),
      ]);
    },
  });

  const decide = async (
    decision: "approve" | "deny",
    edits: ApprovalEdit[],
  ) => {
    try {
      await mutation.mutateAsync({
        id,
        decision,
        expectedHash: inputHash,
        ...(decision === "approve" && edits.length > 0 && { edits }),
      });
      useCardDrafts.getState().clearDraft(id);
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return {
    decide,
    deciding: mutation.isPending ? mutation.variables.decision : null,
  };
}
