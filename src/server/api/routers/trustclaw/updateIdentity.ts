import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { withInstanceLock } from "./agent/conversation/with-instance-lock";
import { applyWritingStyle } from "./apply-writing-style";
import { renameAssistant } from "./rename-assistant";
import { updateIdentityInput } from "./updateIdentity.schema";

export const updateIdentity = protectedProcedure
  .input(updateIdentityInput)
  .mutation(async ({ ctx, input: { name, writingStyle, customStyle } }) => {
    const userId = ctx.session.user.id;
    const { id: instanceId } = await requireInstance(userId);

    await withInstanceLock(instanceId, async (tx) => {
      const { userPrompt, ...prompts } =
        await tx.composioClawInstance.findUniqueOrThrow({
          where: { id: instanceId },
          select: { identityPrompt: true, soulPrompt: true, userPrompt: true },
        });
      const own =
        customStyle ??
        (writingStyle === "custom"
          ? (
              await tx.onboardingState.findUnique({
                where: { userId },
                select: { customStyle: true },
              })
            )?.customStyle
          : null) ??
        null;
      if (writingStyle === "custom" && !own) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Describe how it should write first.",
        });
      }
      await tx.composioClawInstance.update({
        where: { id: instanceId },
        data: {
          ...(name !== undefined && renameAssistant(prompts, name)),
          ...(writingStyle !== undefined && {
            userPrompt: applyWritingStyle(userPrompt, writingStyle, own),
          }),
        },
      });
      // Where the app reads both from. New accounts have no row yet.
      const saved = {
        ...(name !== undefined && { name }),
        ...(writingStyle !== undefined && { writingStyle }),
        ...(customStyle !== undefined && { customStyle }),
      };
      await tx.onboardingState.upsert({
        where: { userId },
        create: { userId, currentStep: "done", ...saved },
        update: saved,
      });
    });
    return { success: true };
  });
