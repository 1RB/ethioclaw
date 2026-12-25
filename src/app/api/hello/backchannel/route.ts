import { endHelloSessions } from "~/server/hello/end-hello-sessions";
import { isHelloConfigured } from "~/server/hello/is-hello-configured";

/** hello calls this when someone signs out there or disconnects EthioClaw. */
export async function POST(request: Request): Promise<Response> {
  if (!isHelloConfigured()) return new Response(null, { status: 404 });
  const form = await request.formData().catch(() => null);
  const token = form?.get("logout_token");
  const isDone = typeof token === "string" && (await endHelloSessions(token));
  return new Response(null, {
    status: isDone ? 200 : 400,
    headers: { "Cache-Control": "no-store" },
  });
}
