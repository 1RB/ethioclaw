import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "../assistant/require-instance";
import { getStillInput } from "./getStill.schema";

/**
 * What the picture of the last page of a reply shows. The picture itself is at
 * /api/browser/still/<messageId>. Null if there is none.
 */
export const getStill = protectedProcedure
  .input(getStillInput)
  .query(async ({ ctx, input: { messageId } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    return db.browserStill.findFirst({
      where: { messageId, instanceId },
      select: {
        url: true,
        title: true,
        width: true,
        height: true,
        updatedAt: true,
      },
    });
  });
