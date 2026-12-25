import { zodSchema } from "ai";
import type { Tool } from "ai";
import { db } from "~/server/clients/db";
import { toPrismaJson } from "../context/build-context";
import { panelSaveSchema, type PanelSaveInput } from "./panel-save.schema";

const MAX_PANELS = 30;

export function createPanelSaveTool(
  instanceId: string,
): Tool<PanelSaveInput, Record<string, unknown>> {
  return {
    description:
      "Create or update a live panel (mini dashboard, tracker, checklist or table) that appears as a card in the thread",
    inputSchema: zodSchema(panelSaveSchema),
    execute: async ({ key, title, emoji, blocks, refreshPrompt }) => {
      const where = { instanceId_key: { instanceId, key } };
      const existing = await db.panel.findUnique({
        where,
        select: { id: true },
      });
      if (
        !existing &&
        (await db.panel.count({ where: { instanceId } })) >= MAX_PANELS
      ) {
        return {
          error: "Panel limit reached. Ask the user which one to delete.",
        };
      }

      const data = {
        title,
        emoji: emoji ?? null,
        blocks: toPrismaJson(blocks),
        refreshPrompt: refreshPrompt ?? null,
        refreshedAt: new Date(),
      };
      const panel = await db.panel.upsert({
        where,
        create: { instanceId, key, ...data },
        update: data,
        select: { id: true },
      });
      return { saved: true, panelId: panel.id, title };
    },
  };
}
