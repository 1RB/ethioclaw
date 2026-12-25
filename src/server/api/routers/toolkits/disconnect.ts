import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { disconnectApps } from "./connected-accounts";
import { disconnectInput, disconnectOutput } from "./disconnect.schema";

const TIMEOUT_MS = 15_000;

/** Succeeds too if there was nothing to disconnect. */
export const disconnect = protectedProcedure
  .input(disconnectInput)
  .output(disconnectOutput)
  .mutation(async ({ ctx, input: { toolkit } }) => {
    const left = await disconnectApps(ctx.session.user.id, {
      toolkit,
      timeoutMs: TIMEOUT_MS,
    });
    if (left?.length !== 0) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "That didn't work. It is still connected. Try again.",
      });
    }
    return { success: true };
  });
