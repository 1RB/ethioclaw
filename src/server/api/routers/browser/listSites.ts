import { protectedProcedure } from "~/server/api/trpc";
import { listSites as findSites } from "~/server/browser/signed-in/list-sites";
import { loadState } from "~/server/browser/signed-in/stored-state";
import { requireInstance } from "../assistant/require-instance";

/** The sites that the assistant's browser is signed in to. */
export const listSites = protectedProcedure.query(async ({ ctx }) => {
  const { id: instanceId } = await requireInstance(ctx.session.user.id);
  return findSites(await loadState(instanceId));
});
