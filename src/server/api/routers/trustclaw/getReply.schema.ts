import { z } from "zod";

export const getReplyInput = z.object({ userMessageId: z.string().min(1) });

export type GetReplyInput = z.infer<typeof getReplyInput>;
