import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { toPrismaJson } from "../trustclaw/agent/context/build-context";
import { panelBlocks } from "../trustclaw/agent/tools/panel-save.schema";
import { requireInstance } from "./require-instance";
import { updatePanelInput } from "./updatePanel.schema";

const lockedPanelRow = z.object({ blocks: panelBlocks });

export const updatePanel = protectedProcedure
  .input(updatePanelInput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);

    await db.$transaction(async (tx) => {
      // Row lock: quick taps on a checklist each rewrite the same JSON.
      const [panel] = z.array(lockedPanelRow).parse(
        await tx.$queryRaw`
          SELECT blocks FROM composio_claw_panel
          WHERE id = ${input.id} AND "instanceId" = ${instanceId}
          FOR UPDATE
        `,
      );
      if (!panel) throw new TRPCError({ code: "NOT_FOUND" });

      const { check } = input;
      if (check) {
        const block = panel.blocks[check.block];
        const item =
          block?.type === "checklist" ? block.items[check.item] : undefined;
        if (item?.text !== check.text) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "This panel has changed",
          });
        }
        item.done = check.done;
      }

      await tx.panel.update({
        where: { id: input.id },
        data: {
          ...(input.pinned !== undefined && { pinned: input.pinned }),
          ...(check && { blocks: toPrismaJson(panel.blocks) }),
        },
      });
    });

    return { id: input.id };
  });
