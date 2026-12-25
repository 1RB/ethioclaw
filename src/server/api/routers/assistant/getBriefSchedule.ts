import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "./require-instance";

export const getBriefSchedule = protectedProcedure.query(async ({ ctx }) => {
  const { id: instanceId } = await requireInstance(ctx.session.user.id);
  const job = await db.cronJob.findFirst({
    where: { instanceId, kind: "brief" },
    select: { expression: true, enabled: true, timezone: true },
  });
  const [minute = "0", hour = "7", , , days = "*"] =
    job?.expression.split(" ") ?? [];

  return {
    enabled: job?.enabled ?? false,
    time: `${hour.padStart(2, "0")}:${minute.padStart(2, "0")}`,
    weekdaysOnly: days === "1-5",
    timezone: job?.timezone ?? null,
  };
});
