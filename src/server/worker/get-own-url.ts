import { env } from "~/env";

/**
 * Where this app reaches itself for work in a request of its own. The public
 * address leads to the other server when this one is the worker.
 */
export function getOwnUrl(): string {
  return env.IS_WORKER === "true"
    ? `http://127.0.0.1:${process.env.PORT ?? "3000"}`
    : env.NEXT_PUBLIC_APP_URL;
}
