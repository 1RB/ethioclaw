import { z } from "zod";

export const whisperOutput = z.object({
  result: z.object({
    text: z.string(),
    transcription_info: z.object({ duration: z.number() }).partial().optional(),
  }),
});

export const drawingOutput = z.object({
  result: z.object({ image: z.string().min(1) }),
});
