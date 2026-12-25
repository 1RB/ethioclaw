import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { computeNextRunAt } from "../trustclaw/agent/tools/cron-utils";
import { BRIEF_PROMPT } from "./brief-prompt";
import { requireInstance } from "./require-instance";
import { setBriefScheduleInput } from "./setBriefSchedule.schema";

export const setBriefSchedule = protectedProcedure
  .input(setBriefScheduleInput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const [hour, minute] = input.time.split(":").map(Number);
    const expression = `${minute} ${hour} * * ${input.weekdaysOnly ? "1-5" : "*"}`;

    const data = {
      expression,
      prompt: BRIEF_PROMPT,
      timezone: input.timezone,
      enabled: input.enabled,
      nextRunAt: input.enabled
        ? computeNextRunAt(expression, input.timezone)
        : null,
      lockedAt: null,
      lockedBy: null,
    };

    await db.$transaction(async (tx) => {
      const { count } = await tx.cronJob.updateMany({
        where: { instanceId, kind: "brief" },
        data,
      });
      if (count === 0) {
        await tx.cronJob.create({ data: { instanceId, kind: "brief", ...data } });
      }
    });
    return { enabled: input.enabled };
  });
