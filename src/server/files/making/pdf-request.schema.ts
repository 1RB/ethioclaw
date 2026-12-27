import { z } from "zod";

/** The worker takes requests of up to 1 MB. */
export const MAX_HTML_BYTES = 900_000;

export const pdfRequest = z.object({
  pdf: z.object({ instanceId: z.string().min(1), html: z.string().min(1) }),
});
