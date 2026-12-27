import { z } from "zod";
import { storageRequest } from "~/server/files/storage/storage-request.schema";

/** What the worker has no key for. */
export const workerFilesInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sign"), request: storageRequest }),
  z.object({
    action: z.literal("transcribe"),
    instanceId: z.string().min(1),
    fileId: z.string().min(1),
  }),
  z.object({ action: z.literal("draw"), prompt: z.string().min(1).max(2_048) }),
]);
export type WorkerFilesInput = z.infer<typeof workerFilesInput>;

/** Null without a bucket. */
export const workerSignOutput = z.object({ url: z.string().nullable() });

/** Null if nothing is set up for it. */
export const workerTranscribeOutput = z
  .object({ text: z.string(), seconds: z.number() })
  .nullable();

/** Base64, or null if nothing is set up for it. */
export const workerDrawOutput = z.object({ image: z.string().nullable() });
