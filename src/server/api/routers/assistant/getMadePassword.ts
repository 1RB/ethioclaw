import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { unseal } from "~/server/saved-logins/seal";
import { getMadePasswordInput } from "./getMadePassword.schema";
import { requireInstance } from "./require-instance";

/**
 * A password that was made up for a new account, for the user to sign in elsewhere.
 * One they typed themselves is never sent out again. A mutation, so that no cache
 * keeps it.
 */
export const getMadePassword = protectedProcedure
  .input(getMadePasswordInput)
  .mutation(async ({ ctx, input: { id } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const login = await db.savedLogin.findFirst({
      where: { id, instanceId, madeAt: { not: null } },
      select: { origin: true, password: true },
    });
    const password =
      login && unseal(login.password, `${instanceId} ${login.origin}`);
    if (!password) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "This password can't be opened any more.",
      });
    }
    return { password };
  });
