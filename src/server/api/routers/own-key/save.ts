import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { checkKey } from "~/server/own-key/check-key";
import { storeKey } from "~/server/own-key/stored-key";
import { requireInstance } from "../assistant/require-instance";
import { CHECK_TEXTS } from "./describe-check";
import { saveOwnKeyInput } from "./save.schema";

/** Keeps a key once Claude answered with it. It takes the place of an older one. */
export const save = protectedProcedure
  .input(saveOwnKeyInput)
  .mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    await requireInstance(userId);
    const check = await checkKey(input.key);
    if (check !== "works") {
      throw new TRPCError({ code: "CONFLICT", message: CHECK_TEXTS[check] });
    }
    const owner = { userId, sessionId: ctx.session.session.id };
    if (!(await storeKey(owner, input.key))) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Your key wasn't saved. Reload the page and try again.",
      });
    }
  });
