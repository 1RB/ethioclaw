import moment from "moment";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "../assistant/require-instance";
import { composingOutput } from "./composing.schema";

/** A bit longer than the 2s between two signals of a client. */
const COMPOSING_MS = 3_500;

/** Says that the user is typing, so that a run waits for them. */
export const composing = protectedProcedure
  .output(composingOutput)
  .mutation(async ({ ctx }) => {
    const { id } = await requireInstance(ctx.session.user.id);
    const until = moment().add(COMPOSING_MS, "ms").toDate();
    await db.composioClawInstance.update({
      where: { id },
      data: { composingUntil: until },
      select: { id: true },
    });
    return { until };
  });
