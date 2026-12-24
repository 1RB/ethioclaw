import { z } from "zod";
import { threadMessage } from "./thread-message";

export const restoreInput = z.object({ id: z.string().min(1) });
export type RestoreInput = z.infer<typeof restoreInput>;

export const restoreOutput = z.object({
  /** Null once the text is gone for good. */
  message: threadMessage.nullable(),
});
export type RestoreOutput = z.infer<typeof restoreOutput>;
