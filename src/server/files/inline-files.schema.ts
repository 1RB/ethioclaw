import { z } from "zod";

const plainBlock = z.object({ type: z.string() }).passthrough();

/** A picture or a document that is named by its address. */
export const referencedBlock = z
  .object({
    type: z.enum(["image", "document"]),
    source: z.object({ type: z.literal("url"), url: z.string() }),
  })
  .passthrough();

/** What a tool returned can have pictures in it too. */
export const resultBlock = z
  .object({ type: z.literal("tool_result"), content: z.array(plainBlock) })
  .passthrough();

export const claudeRequest = z
  .object({
    messages: z.array(
      z
        .object({ content: z.union([z.string(), z.array(plainBlock)]) })
        .passthrough(),
    ),
  })
  .passthrough();

export type ClaudeBlock = z.infer<typeof plainBlock>;
