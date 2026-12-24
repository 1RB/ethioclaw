import { protectedProcedure } from "~/server/api/trpc";
import { disconnectApps } from "./connected-accounts";
import { disconnectAllOutput } from "./disconnectAll.schema";

const TIMEOUT_MS = 15_000;

/** For apps that stayed connected when their assistant was deleted. */
export const disconnectAll = protectedProcedure
  .output(disconnectAllOutput)
  .mutation(async ({ ctx }) => ({
    stillConnected: await disconnectApps(ctx.session.user.id, {
      timeoutMs: TIMEOUT_MS,
    }),
  }));
