import { getAssistantName, greeting } from "~/lib/greeting";
import { db } from "~/server/clients/db";
import { addMessage } from "./agent/conversation/add-message";
import { applyWritingStyle } from "./apply-writing-style";
import { findTimezone } from "./find-timezone";
import { createIdentityPrompt } from "./rename-assistant";
import { writingStyle } from "./updateIdentity.schema";
import { WELCOME_ID_PREFIX } from "./welcome-id";

/** The database default. Someone who chose UTC has "Etc/UTC". */
const UNSET_TIMEZONE = "UTC";

/** What someone chose who left the setup screens of an earlier version half-way. */
function getSavedPrompts(
  saved: {
    name: string;
    writingStyle: string | null;
    customStyle: string | null;
  } | null,
) {
  const name = saved?.name.trim();
  const style = writingStyle.safeParse(saved?.writingStyle);
  return {
    identityPrompt: name ? createIdentityPrompt(name) : null,
    userPrompt: style.success
      ? applyWritingStyle(null, style.data, saved?.customStyle ?? null)
      : null,
  };
}

/**
 * The user's assistant. Without one it is created, with its greeting. Null if
 * they deleted it, which only `startAgain` undoes. `timezone` is what the device
 * says and may be anything.
 */
export async function ensureInstance(
  userId: string,
  timezone: string | null,
): Promise<{ id: string } | null> {
  const existing = await db.composioClawInstance.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (existing) return existing;

  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      assistantDeletedAt: true,
      onboardingState: {
        select: { name: true, writingStyle: true, customStyle: true },
      },
    },
  });
  if (!user || user.assistantDeletedAt) return null;
  const saved = user.onboardingState;

  return db.$transaction(async (tx) => {
    // Unlike `create`, this leaves the transaction usable when another tab was first.
    const { count } = await tx.composioClawInstance.createMany({
      data: [{ userId, ...getSavedPrompts(saved) }],
      skipDuplicates: true,
    });
    const instance = await tx.composioClawInstance.findUniqueOrThrow({
      where: { userId },
      select: { id: true },
    });
    if (count === 0) return instance;

    await addMessage(tx, {
      id: `${WELCOME_ID_PREFIX}${instance.id}`,
      instanceId: instance.id,
      role: "assistant",
      messageType: "regular",
      source: "web",
      content: [
        {
          type: "text",
          text: greeting(getAssistantName(saved?.name)).join("\n\n"),
        },
      ],
      needsReply: false,
    });
    const known = findTimezone(timezone);
    if (known) {
      await tx.user.updateMany({
        where: { id: userId, timezone: UNSET_TIMEZONE },
        data: { timezone: known },
      });
    }
    return instance;
  });
}
