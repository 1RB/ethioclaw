import { zodSchema } from "ai";
import type { Tool } from "ai";
import { withdrawApprovals } from "../approvals/withdraw-approvals";
import { withInstanceLock } from "../conversation/with-instance-lock";
import {
  withdrawRequestSchema,
  type WithdrawRequestInput,
} from "./withdraw-request.schema";

/** Can only cancel something that waits, never approve it or undo it. */
export function createWithdrawRequestTool(
  instanceId: string,
): Tool<WithdrawRequestInput, { withdrawn: boolean; message: string }> {
  return {
    description:
      "Take back a request that is still waiting on a card, because the user corrected it. Then make the corrected call",
    inputSchema: zodSchema(withdrawRequestSchema),
    execute: async ({ approvalId }) => {
      const withdrawn = await withInstanceLock(instanceId, (tx) =>
        withdrawApprovals(tx, {
          instanceId,
          as: "replaced",
          target: { approvalId },
        }),
      );
      return withdrawn.length > 0
        ? { withdrawn: true, message: "Withdrawn. It will not be done." }
        : {
            withdrawn: false,
            message:
              "It wasn't waiting any more. It may have been approved already, so check before you make another request.",
          };
    },
  };
}
