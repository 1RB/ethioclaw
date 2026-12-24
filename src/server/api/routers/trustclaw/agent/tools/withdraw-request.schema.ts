import { z } from "zod";

export const withdrawRequestSchema = z.object({
  approvalId: z.string().min(1).describe("The approvalId of the waiting card"),
});

export type WithdrawRequestInput = z.infer<typeof withdrawRequestSchema>;
