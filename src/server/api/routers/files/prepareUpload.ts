import { protectedProcedure } from "~/server/api/trpc";
import { prepareUpload as prepare } from "~/server/files/prepare-upload";
import { requireInstance } from "../assistant/require-instance";
import {
  prepareUploadInput,
  prepareUploadOutput,
} from "./prepareUpload.schema";
import { withFileErrors } from "./with-file-errors";

export const prepareUpload = protectedProcedure
  .input(prepareUploadInput)
  .output(prepareUploadOutput)
  .mutation(async ({ ctx, input }) => {
    const { id } = await requireInstance(ctx.session.user.id);
    return withFileErrors(() => prepare(id, input));
  });
