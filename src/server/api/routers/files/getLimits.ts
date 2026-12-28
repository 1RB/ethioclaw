import { protectedProcedure } from "~/server/api/trpc";
import {
  DATABASE_LIMITS,
  MAX_FILES_PER_MESSAGE,
  STORAGE_LIMITS,
} from "~/server/files/file-limits";
import { hasBucket } from "~/server/files/storage/has-bucket";
import { getLimitsOutput } from "./getLimits.schema";

/** So that a file that is too large is refused before it is sent. */
export const getLimits = protectedProcedure
  .output(getLimitsOutput)
  .query(() => ({
    maxBytes: (hasBucket() ? STORAGE_LIMITS : DATABASE_LIMITS).maxBytes,
    maxPerMessage: MAX_FILES_PER_MESSAGE,
  }));
