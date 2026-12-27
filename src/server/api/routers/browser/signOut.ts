import { protectedProcedure } from "~/server/api/trpc";
import { signOutBrowser } from "~/server/browser/signed-in/sign-out-browser";
import { requireInstance } from "../assistant/require-instance";
import { signOutInput } from "./signOut.schema";

/** Makes the browser forget a site, or everything. */
export const signOut = protectedProcedure
  .input(signOutInput)
  .mutation(async ({ ctx, input: { site } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    return { isOpenElsewhere: !(await signOutBrowser(instanceId, site)) };
  });
