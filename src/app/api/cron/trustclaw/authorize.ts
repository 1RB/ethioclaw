import { env } from "~/env";

/**
 * Checks `Authorization: Bearer <CRON_SECRET>`, which Vercel sends with crons and
 * our own server-to-server calls send too. Returns the refusal, or null if the
 * call may go on. In development it always may, so the local script works.
 */
export function authorizeCron(request: Request): Response | null {
  if (env.NODE_ENV === "development") return null;
  // Fail closed before the comparison: with CRON_SECRET missing, the expected
  // header would read `Bearer undefined` and let in anyone who sends that.
  if (typeof env.CRON_SECRET !== "string" || env.CRON_SECRET.length === 0) {
    return new Response("Server misconfigured: CRON_SECRET missing", {
      status: 503,
    });
  }
  const auth = request.headers.get("authorization") ?? "";
  return auth === `Bearer ${env.CRON_SECRET}`
    ? null
    : new Response("Unauthorized", { status: 401 });
}
