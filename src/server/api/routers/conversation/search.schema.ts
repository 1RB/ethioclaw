import { z } from "zod";

export const searchInput = z.object({
  query: z.string().trim().min(2).max(100),
  cursor: z.string().max(200).nullish(),
});
export type SearchInput = z.infer<typeof searchInput>;

export const searchOutput = z.object({
  /** Newest first. */
  hits: z.array(
    z.object({
      messageId: z.string(),
      role: z.enum(["user", "assistant"]),
      snippet: z.string(),
      at: z.date(),
    }),
  ),
  nextCursor: z.string().nullable(),
});
export type SearchOutput = z.infer<typeof searchOutput>;
