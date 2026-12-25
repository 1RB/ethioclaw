import type { StepResult, ToolSet } from "ai";
import { z } from "zod";

const heldOutput = z.object({
  status: z.literal("approval_required"),
  approvalId: z.string(),
  title: z.string(),
});

type HeldCall = Pick<z.infer<typeof heldOutput>, "approvalId" | "title">;

/** The calls that were held for approval during a run, without repeats. */
export function getHeldCalls(steps: StepResult<ToolSet>[]): HeldCall[] {
  const held = new Map<string, HeldCall>();
  for (const step of steps) {
    for (const { output } of step.toolResults) {
      const parsed = heldOutput.safeParse(output);
      if (!parsed.success) continue;
      const { approvalId, title } = parsed.data;
      held.set(approvalId, { approvalId, title });
    }
  }
  return [...held.values()];
}
