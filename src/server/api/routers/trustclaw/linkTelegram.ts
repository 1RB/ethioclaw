import { randomBytes } from "crypto";
import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { env } from "~/env";
import { isTelegramConfigured } from "~/server/clients/telegram";

const LINK_TOKEN_TTL_MS = 15 * 60 * 1000;
/** A token with less time left than this is replaced, not handed out again. */
const MIN_REMAINING_MS = 5 * 60 * 1000;

export const linkTelegram = protectedProcedure.mutation(async ({ ctx }) => {
  if (!isTelegramConfigured()) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Telegram is not configured on this deployment",
    });
  }

  const userId = ctx.session.user.id;

  return db.$transaction(async (tx) => {
    const instance = await tx.composioClawInstance.findUnique({
      where: { userId },
      select: {
        id: true,
        telegramLinkToken: true,
        telegramLinkTokenExpiresAt: true,
        telegramChatId: true,
      },
    });

    if (!instance) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "No EthioClaw instance found. Create one first.",
      });
    }

    if (instance.telegramChatId) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Telegram is already linked",
      });
    }

    const { telegramLinkToken, telegramLinkTokenExpiresAt } = instance;
    const remainingMs = telegramLinkTokenExpiresAt
      ? telegramLinkTokenExpiresAt.getTime() - Date.now()
      : 0;

    if (
      telegramLinkToken &&
      telegramLinkTokenExpiresAt &&
      remainingMs > MIN_REMAINING_MS
    ) {
      return {
        token: telegramLinkToken,
        botUsername: env.TELEGRAM_BOT_USERNAME,
        expiresAt: telegramLinkTokenExpiresAt,
        expiresInMs: remainingMs,
      };
    }

    const token = randomBytes(16).toString("hex");
    const expiresAt = new Date(Date.now() + LINK_TOKEN_TTL_MS);

    await tx.composioClawInstance.update({
      where: { id: instance.id },
      data: {
        telegramLinkToken: token,
        telegramLinkTokenExpiresAt: expiresAt,
      },
    });

    return {
      token,
      botUsername: env.TELEGRAM_BOT_USERNAME,
      expiresAt,
      // A duration, so the browser's clock doesn't have to match ours.
      expiresInMs: LINK_TOKEN_TTL_MS,
    };
  });
});
