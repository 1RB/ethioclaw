import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { panelBlocks } from "../trustclaw/agent/tools/panel-save.schema";
import { requireInstance } from "./require-instance";

export const listPanels = protectedProcedure.query(async ({ ctx }) => {
  const { id: instanceId } = await requireInstance(ctx.session.user.id);

  const panels = await db.panel.findMany({
    where: { instanceId },
    orderBy: [{ pinned: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      title: true,
      emoji: true,
      blocks: true,
      refreshPrompt: true,
      pinned: true,
      refreshedAt: true,
    },
  });

  return panels.flatMap((panel) => {
    const blocks = panelBlocks.safeParse(panel.blocks);
    return blocks.success ? [{ ...panel, blocks: blocks.data }] : [];
  });
});
