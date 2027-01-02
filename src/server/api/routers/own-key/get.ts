import moment from "moment";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { getUsageDay } from "../trustclaw/ai-limit/usage-day";
import { getOwnKeyOutput } from "./get.schema";

const MICROS_PER_DOLLAR = 1_000_000;

/** Null if they have none. */
export const get = protectedProcedure
  .output(getOwnKeyOutput)
  .query(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    const [key, usage] = await Promise.all([
      db.ownKey.findUnique({
        where: { userId },
        select: { ending: true, problem: true },
      }),
      db.aiUsage.findUnique({
        where: {
          userId_day: { userId, day: moment.utc(getUsageDay()).toDate() },
        },
        select: { ownMicros: true },
      }),
    ]);
    return (
      key && {
        ending: key.ending,
        state: key.problem ?? "works",
        spentToday: Number(usage?.ownMicros ?? 0) / MICROS_PER_DOLLAR,
      }
    );
  });
