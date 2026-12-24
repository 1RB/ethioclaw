import { zodSchema } from "ai";
import type { Tool } from "ai";
import { acknowledgeSchema, type AcknowledgeInput } from "./acknowledge.schema";

/**
 * Ends the turn without text. Whether it may is decided once its step is over:
 * calls of one step run side by side, so here nothing is known about the others.
 */
export function createAcknowledgeTool(): Tool<
  AcknowledgeInput,
  { message: string }
> {
  return {
    description:
      "End your turn without writing anything. Use it alone, as your only call, when words would add nothing: they said thanks or ok, or everything left is on a card",
    inputSchema: zodSchema(acknowledgeSchema),
    execute: async () => ({
      message:
        "If you still see this, it didn't end your turn: you called it beside something else, or something was skipped, failed or is waiting. Finish in words instead.",
    }),
  };
}
