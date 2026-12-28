import { requireInstanceId } from "~/app/api/chat/require-instance-id";
import { db } from "~/server/clients/db";

/** The last page that a reply had open, as a JPEG, for its owner. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ messageId: string }> },
) {
  const instanceId = await requireInstanceId(request);
  if (instanceId instanceof Response) return instanceId;
  const { messageId } = await params;
  const still = await db.browserStill.findFirst({
    where: { messageId, instanceId },
    select: { image: true, updatedAt: true },
  });
  if (!still) {
    return new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  const tag = `"${still.updatedAt.getTime()}"`;
  const headers = {
    ETag: tag,
    // It is replaced while the reply goes on.
    "Cache-Control": "private, no-cache",
    Vary: "Cookie",
  };
  if (request.headers.get("if-none-match") === tag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(new Uint8Array(still.image), {
    headers: {
      ...headers,
      "Content-Type": "image/jpeg",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
