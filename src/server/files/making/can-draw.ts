import { env } from "~/env";

/** The worker has no key, so it can only find out by asking for a picture. */
export function canDraw(): boolean {
  return (
    env.IS_WORKER === "true" ||
    (!!env.CLOUDFLARE_ACCOUNT_ID && !!env.CLOUDFLARE_AI_TOKEN)
  );
}
