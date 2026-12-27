import { protectedProcedure } from "~/server/api/trpc";
import { finishUpload as finish } from "~/server/files/finish-upload";
import { requireInstance } from "../assistant/require-instance";
import { finishUploadInput, finishUploadOutput } from "./finishUpload.schema";
import { withFileErrors } from "./with-file-errors";

export const finishUpload = protectedProcedure
  .input(finishUploadInput)
  .output(finishUploadOutput)
  .mutation(async ({ ctx, input: { fileId } }) => {
    const { id } = await requireInstance(ctx.session.user.id);
    return withFileErrors(() => finish(id, fileId));
  });
