import { z } from "zod";

const onPage = z.object({ page: z.string().url() });

/** The site on which a yes to this also covers more of the same, or null. */
export function getCoveredSite(
  toolName: string,
  input: Record<string, unknown>,
): string | null {
  if (!toolName.startsWith("browser_")) return null;
  const parsed = onPage.safeParse(input);
  return parsed.success ? new URL(parsed.data.page).host : null;
}
