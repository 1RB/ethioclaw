import { protectedProcedure } from "~/server/api/trpc";
import { withTimeout } from "~/server/with-timeout";
import { findConnectedAccounts, getAppNames } from "./connected-accounts";
import { disconnectAllOutput } from "./disconnectAll.schema";

const TIMEOUT_MS = 6_000;

/** The names of the apps that work now, for the screen after deleting. */
export const getStillConnected = protectedProcedure
  .output(disconnectAllOutput)
  .query(async ({ ctx }) => {
    try {
      const accounts = await withTimeout(
        findConnectedAccounts(ctx.session.user.id, { isActiveOnly: true }),
        TIMEOUT_MS,
        "Composio didn't answer in time",
      );
      return { stillConnected: getAppNames(accounts) };
    } catch (error) {
      console.error("[toolkits] reading the connections failed:", error);
      return { stillConnected: null };
    }
  });
