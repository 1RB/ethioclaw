import { TRPCError } from "@trpc/server";
import type { Tx } from "./agent/conversation/with-instance-lock";
import { applyWritingStyle } from "./apply-writing-style";
import { renameAssistant } from "./rename-assistant";
import type { UpdateIdentityInput } from "./updateIdentity.schema";

/** Changes only what is named, in the prompts and where the app reads it from. */
export async function saveIdentity(
  tx: Tx,
  { instanceId, userId }: { instanceId: string; userId: string },
  { name, writingStyle, customStyle }: UpdateIdentityInput,
): Promise<void> {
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
  const isDropped =
    writingStyle === null &&
    applyWritingStyle(userPrompt, null, null) !== userPrompt;
  if (isDropped && prompts.soulPrompt !== null) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "This assistant has a style from its first setup, so there is no standard one to go back to. Choose or describe one instead.",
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
  // New accounts have no row yet.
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
}
