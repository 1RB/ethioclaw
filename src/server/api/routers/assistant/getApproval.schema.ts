import { z } from "zod";

export const getApprovalInput = z.object({ id: z.string().min(1) });

export type GetApprovalInput = z.infer<typeof getApprovalInput>;
