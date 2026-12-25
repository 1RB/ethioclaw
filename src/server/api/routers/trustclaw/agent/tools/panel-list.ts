import { z } from "zod";
import { zodSchema } from "ai";
import type { Tool } from "ai";
import { db } from "~/server/clients/db";
import { toJsonValue } from "../context/build-context";
import type { JsonValue } from "../types";

export function createPanelListTool(
  instanceId: string,
): Tool<Record<string, never>, { panels: JsonValue }> {
  return {
    description: "List the user's panels with their keys and current contents",
    inputSchema: zodSchema(z.object({}).strict()),
    execute: async () => {
      const panels = await db.panel.findMany({
        where: { instanceId },
        select: { key: true, title: true, blocks: true, refreshPrompt: true },
        orderBy: { updatedAt: "desc" },
      });
      return { panels: toJsonValue(panels) };
    },
  };
}
