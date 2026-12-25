import { auth } from "~/server/auth";
import { storedContent } from "~/server/api/routers/trustclaw/agent/stored-content.schema";
import { db } from "~/server/clients/db";
import { getRaster } from "./get-raster";

const refuse = (status: number, message: string) =>
  new Response(message, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

/** One image of a stored message, for its owner. `index` counts its images from 0. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ messageId: string; index: string }> },
) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return refuse(401, "Unauthorized");

  const { messageId, index } = await params;
  if (!/^\d{1,2}$/.test(index)) return refuse(404, "Not found");

  const message = await db.message.findFirst({
    where: {
      id: messageId,
      role: "user",
      deletedAt: null,
      instance: { userId: session.user.id },
    },
    select: { content: true },
  });
  const image = storedContent
    .parse(message?.content)
    .filter((part) => part.type === "image")[Number(index)];
  const raster = image && getRaster(image.image);
  if (!raster) return refuse(404, "Not found");

  return new Response(raster.bytes, {
    headers: {
      "Content-Type": raster.type,
      "Content-Length": String(raster.bytes.length),
      "Content-Disposition": "inline",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
      // An image never changes. Vary keeps it from whoever signs in here next.
      "Cache-Control": "private, max-age=31536000, immutable",
      Vary: "Cookie",
    },
  });
}
