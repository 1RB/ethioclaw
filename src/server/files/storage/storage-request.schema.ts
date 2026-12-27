import { z } from "zod";

/** `files/<instance>/<file>` */
const storageKey = z.string().regex(/^files\/[\w-]{1,64}\/[\w-]{1,64}$/);

/** What an address into the bucket is for. */
export const storageRequest = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("PUT"),
    key: storageKey,
    /** The upload has to say the same in its `Content-Type`. */
    mediaType: z.string(),
    /** Exactly as many bytes, or the bucket refuses it. */
    size: z.number().int().positive(),
  }),
  z.object({
    method: z.literal("GET"),
    key: storageKey,
    /** How it is served to a browser. */
    serve: z
      .object({ mediaType: z.string(), disposition: z.string() })
      .optional(),
  }),
  z.object({ method: z.literal("DELETE"), key: storageKey }),
]);
export type StorageRequest = z.infer<typeof storageRequest>;
