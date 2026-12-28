import { requireInstanceId } from "~/app/api/chat/require-instance-id";
import { canBrowse, watchBrowser } from "~/server/browser/ask-browser";
import { sessionName } from "~/server/browser/control/control.schema";
import { LIVE_HEADERS } from "~/server/browser/live/live-headers";

const refuse = (status: number, message: string) =>
  new Response(message, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

/**
 * The user's own browser as it is right now, as lines of JSON, see
 * `live-event.schema.ts`. `?session=` names one, `?wait=1` waits for it to open.
 */
export async function GET(request: Request) {
  const instanceId = await requireInstanceId(request);
  if (instanceId instanceof Response) return instanceId;
  if (!canBrowse()) return refuse(404, "There is no browser");

  const query = new URL(request.url).searchParams;
  const session = sessionName.nullable().safeParse(query.get("session"));
  if (!session.success) return refuse(400, "Invalid session");
  const lines = await watchBrowser({
    instanceId,
    session: session.data,
    shouldWait: query.get("wait") === "1",
  });
  if (!lines) return refuse(503, "The browser can't be reached");
  return new Response(lines, { headers: LIVE_HEADERS });
}

export const maxDuration = 300;
