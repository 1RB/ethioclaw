import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { describeReset } from "./ai-limit/describe-limit";
import { getReachedLimit, getUsedPercent } from "./ai-limit/get-limits";
import { readUsage } from "./ai-limit/read-usage";
import { getUsageDay } from "./ai-limit/usage-day";
import { getTodayUsageOutput } from "./getTodayUsage.schema";

export const getTodayUsage = protectedProcedure
  .output(getTodayUsageOutput)
  .query(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    const [usage, { timezone }] = await Promise.all([
      readUsage(userId, getUsageDay()),
      db.user.findUniqueOrThrow({
        where: { id: userId },
        select: { timezone: true },
      }),
    ]);
    return {
      percent: getUsedPercent(usage),
      isServiceFull: getReachedLimit(usage) === "total",
      startsAgain: describeReset(timezone),
    };
  });
