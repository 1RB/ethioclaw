import { z } from "zod";

export const writtenRow = z.object({ text: z.string() });
