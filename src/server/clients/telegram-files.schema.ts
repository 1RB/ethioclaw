import { z } from "zod";

export const telegramFileAnswer = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    result: z.object({ file_path: z.string() }),
  }),
  z.object({ ok: z.literal(false), description: z.string() }),
]);
