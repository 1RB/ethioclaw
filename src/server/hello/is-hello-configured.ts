import { env } from "~/env";

export function isHelloConfigured(): boolean {
  return !!env.HELLO_CLIENT_ID && !!env.HELLO_CLIENT_SECRET;
}
