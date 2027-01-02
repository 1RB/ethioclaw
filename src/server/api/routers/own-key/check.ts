import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { checkKey } from "~/server/own-key/check-key";
import { loadKey, setKeyProblem } from "~/server/own-key/stored-key";
import { CHECK_TEXTS } from "./describe-check";

/** Tries the stored key again, such as after credit was added to its account. */
export const check = protectedProcedure.mutation(async ({ ctx }) => {
  const stored = await loadKey(ctx.session.user.id);
  if (!stored?.key) {
    throw new TRPCError({ code: "CONFLICT", message: CHECK_TEXTS.refused });
  }
  const result = await checkKey(stored.key);
  if (result === "works") return setKeyProblem(stored, null);
  if (result === "refused" || result === "no_credit") {
    await setKeyProblem(stored, result);
  }
  throw new TRPCError({ code: "CONFLICT", message: CHECK_TEXTS[result] });
});
