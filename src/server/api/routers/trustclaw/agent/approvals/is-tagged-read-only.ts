import { createComposioClient } from "~/server/clients/composio";

const CHANGE_HINTS = ["destructiveHint", "createHint", "updateHint"];

const cache = new Map<string, boolean>();

function getTool(slug: string) {
  return createComposioClient().tools.getRawComposioToolBySlug(slug);
}

/**
 * Whether Composio itself tags a tool as only reading. An untagged tool or a
 * lookup that failed twice counts as no, so the call is held rather than run.
 */
export async function isTaggedReadOnly(slug: string): Promise<boolean> {
  const key = slug.toUpperCase();
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  try {
    const { tags = [] } = await getTool(key).catch(() => getTool(key));
    const readOnly =
      tags.includes("readOnlyHint") &&
      !CHANGE_HINTS.some((hint) => tags.includes(hint));
    cache.set(key, readOnly);
    return readOnly;
  } catch (error) {
    console.error(`[approvals] tag lookup failed for ${key}:`, error);
    return false;
  }
}
