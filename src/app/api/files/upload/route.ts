import { requireInstanceId } from "~/app/api/chat/require-instance-id";
import { FileError } from "~/server/files/file-error";
import { DATABASE_LIMITS } from "~/server/files/file-limits";
import { storeUpload } from "~/server/files/store-upload";

/**
 * Takes the bytes of an upload that `files.prepareUpload` gave no address for:
 * `?fileId=`, with the file itself as the body.
 */
export async function POST(request: Request) {
  // Other sites can send a body here too, but not with this type.
  if (request.headers.get("content-type") !== "application/octet-stream") {
    return new Response("Send it as application/octet-stream", { status: 415 });
  }
  const instanceId = await requireInstanceId(request);
  if (instanceId instanceof Response) return instanceId;
  const fileId = new URL(request.url).searchParams.get("fileId");
  if (!fileId) return new Response("Missing fileId", { status: 400 });
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > DATABASE_LIMITS.maxBytes) {
    return new Response("That file is too large.", { status: 413 });
  }
  try {
    await storeUpload(
      instanceId,
      fileId,
      new Uint8Array(await request.arrayBuffer()),
    );
  } catch (error) {
    if (!(error instanceof FileError)) throw error;
    return new Response(error.message, { status: 400 });
  }
  return new Response(null, { status: 204 });
}

export const maxDuration = 60;
