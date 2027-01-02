import moment from "moment-timezone";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { describeReset } from "./ai-limit/describe-limit";
import {
  getOwnKeyReason,
  getReachedLimit,
  getUsedPercent,
} from "./ai-limit/get-limits";
import { getLimitRise } from "./ai-limit/new-account";
import { readUsage } from "./ai-limit/read-usage";
import { getUsageDay, getUsageReset } from "./ai-limit/usage-day";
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
    const rise = usage.createdAt && getLimitRise(usage.createdAt);
    return {
      percent: getUsedPercent(usage),
      reached: getReachedLimit(usage),
      ownKey: usage.ownKey,
      ownKeyReason: getOwnKeyReason(usage),
      startsAgainAt: getUsageReset(),
      startsAgain: describeReset(timezone),
      goesUpOn: rise && moment.tz(rise, timezone).format("D MMMM"),
    };
  });
