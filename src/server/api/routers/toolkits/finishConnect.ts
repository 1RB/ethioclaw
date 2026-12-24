import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { withTimeout } from "~/server/with-timeout";
import { requireInstance } from "../assistant/require-instance";
import { ensureAnswered } from "../conversation/ensure-answered";
import { withInstanceLock } from "../trustclaw/agent/conversation/with-instance-lock";
import { findConnectedAccounts } from "./connected-accounts";
import { continueAfterConnect } from "./continue-after-connect";
import {
  finishConnectInput,
  finishConnectOutput,
} from "./finishConnect.schema";

const TIMEOUT_MS = 10_000;

async function isConnected(userId: string, toolkit: string): Promise<boolean> {
  try {
    const accounts = await withTimeout(
      findConnectedAccounts(userId, { toolkit, isActiveOnly: true }),
      TIMEOUT_MS,
      "Composio didn't answer in time",
    );
    return accounts.length > 0;
  } catch (error) {
    console.error("[toolkits] checking the connection failed:", error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Couldn't check the connection. Try again.",
    });
  }
}

/** Asked by a card in the thread. If the app is connected, its request goes on. */
export const finishConnect = protectedProcedure
  .input(finishConnectInput)
  .output(finishConnectOutput)
  .mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    const { id: instanceId } = await requireInstance(userId);
    if (!(await isConnected(userId, input.toolkit))) {
      return { status: "not_connected" };
    }

    const isContinuing = await withInstanceLock(instanceId, (tx) =>
      continueAfterConnect(tx, { instanceId, ...input }),
    );
    if (isContinuing) ensureAnswered(instanceId);
    return { status: isContinuing ? "continuing" : "connected" };
  });
