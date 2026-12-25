import { z } from "zod";
import { MAX_MESSAGE_CHARS } from "./send-message.schema";
import { threadMessage } from "./thread-message";

export const editInput = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
});
export type EditInput = z.infer<typeof editInput>;

export const editOutput = z.object({
  /** "correction": something was done already, so the reply answers the change. */
  outcome: z.enum(["unchanged", "swapped", "rerun", "correction"]),
  message: threadMessage,
});
export type EditOutput = z.infer<typeof editOutput>;
