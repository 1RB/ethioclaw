import { z } from "zod";
import { toolEffect } from "../tool-effect.schema";

export const delegateSchema = z.object({
  name: z.string().min(1).max(40).describe("The crew member's name"),
  task: z
    .string()
    .min(1)
    .max(8000)
    .describe("Self-contained brief: they can't see this conversation"),
});

export type DelegateInput = z.infer<typeof delegateSchema>;

/** One thing a crew member did, kept short because it is stored in the thread. */
export const delegateCall = z.object({
  title: z.string(),
  detail: z.string().nullable(),
  outcome: z.enum(["done", "failed"]),
  approvalId: z.string().optional(),
  effect: toolEffect.optional(),
});

export type DelegateCall = z.infer<typeof delegateCall>;

export const delegateRecord = z.object({
  member: z.string(),
  calls: z.array(delegateCall),
});
