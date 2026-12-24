import { zodSchema } from "ai";
import type { Tool } from "ai";
import { db } from "~/server/clients/db";
import {
  suggestActionSchema,
  type SuggestActionInput,
} from "./suggest-action.schema";

const MAX_OPEN = 20;

export function createSuggestActionTool(
  instanceId: string,
): Tool<SuggestActionInput, Record<string, unknown>> {
  return {
    description:
      "Put a one-tap to-do on the user's Home screen for something you noticed that needs them",
    inputSchema: zodSchema(suggestActionSchema),
    execute: async (input) => {
      const open = await db.suggestion.findMany({
        where: { instanceId, status: "open" },
        select: { title: true },
      });
      if (open.some((s) => s.title === input.title)) {
        return { saved: false, reason: "Already on the user's list" };
      }
      if (open.length >= MAX_OPEN) {
        return { saved: false, reason: "The list is full" };
      }
      const { id: suggestionId } = await db.suggestion.create({
        data: { instanceId, ...input },
        select: { id: true },
      });
      return { saved: true, suggestionId, title: input.title };
    },
  };
}
