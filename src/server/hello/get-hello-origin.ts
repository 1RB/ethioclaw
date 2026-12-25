import { env } from "~/env";
import { isHelloConfigured } from "./is-hello-configured";

/** The one address that hello leads back to. Null if signing in with it is off. */
export function getHelloOrigin(): string | null {
  return isHelloConfigured() ? new URL(env.NEXT_PUBLIC_APP_URL).origin : null;
}
