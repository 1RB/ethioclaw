import { TRPCError } from "@trpc/server";
import { db } from "~/server/clients/db";

export async function requireInstance(userId: string) {
  const instance = await db.composioClawInstance.findUnique({
    where: { userId },
    select: { id: true, approvalMode: true },
  });
  if (!instance) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "EthioClaw instance not found",
    });
  }
  return instance;
}
