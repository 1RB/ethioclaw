import { z } from "zod";

const TIMED_OUT = 408;

const refusal = z.object({
  status: z
    .number()
    .min(400)
    .max(499)
    .refine((status) => status !== TIMED_OUT),
});

/**
 * Whether an app answered and refused a call, so that nothing was done. After any
 * other error the call may have gone through.
 */
export function isRefusal(error: unknown): boolean {
  return refusal.safeParse(error).success;
}
