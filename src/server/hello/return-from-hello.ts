import { createAuthMiddleware } from "better-auth/api";
import { parseState } from "better-auth/oauth2";
import { z } from "zod";

const refusal = z.object({
  error: z.string(),
  state: z.string().min(1),
});

/**
 * Better Auth sends someone who pressed Cancel at hello to one fixed page. This
 * leads them back to the page they came from, where their message still is.
 */
export const returnFromHello = createAuthMiddleware(async (ctx) => {
  if (!ctx.path.startsWith("/oauth2/callback/")) return;
  const query = refusal.safeParse(ctx.query);
  if (!query.success) return;
  const { errorURL } = await parseState(ctx);
  if (!errorURL) return;
  const code =
    query.data.error === "access_denied" ? "access_denied" : "hello_failed";
  const separator = errorURL.includes("?") ? "&" : "?";
  throw ctx.redirect(`${errorURL}${separator}error=${code}`);
});
