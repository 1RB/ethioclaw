import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { deleteFiles } from "~/server/files/delete-files";
import { requireInstance } from "../assistant/require-instance";
import { discardUploadInput } from "./discardUpload.schema";

/** Takes back a file that no message was sent with. One that was sent stays. */
export const discardUpload = protectedProcedure
  .input(discardUploadInput)
  .mutation(async ({ ctx, input: { fileId } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const file = await db.storedFile.findFirst({
      where: { id: fileId, instanceId, isAttached: false },
      select: { id: true },
    });
    if (file) await deleteFiles(instanceId, [file.id]);
  });
