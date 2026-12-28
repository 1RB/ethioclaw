import { requireInstanceId } from "~/app/api/chat/require-instance-id";
import { FileError } from "~/server/files/file-error";
import { getDisposition } from "~/server/files/get-disposition";
import { getDownloadUrl } from "~/server/files/get-download-url";
import { readFile } from "~/server/files/read-file";
import { getRange } from "./get-range";

const PRIVATE = { "Cache-Control": "private, no-store" };

const refuse = (status: number, message: string) =>
  new Response(message, { status, headers: PRIVATE });

/** Only pictures are shown from this address. They can't run anything. */
const SHOWN = /^image\/(png|jpeg|gif|webp)$/;

async function serve(
  request: Request,
  instanceId: string,
  fileId: string,
  isDownload: boolean,
): Promise<Response> {
  const { name, mediaType, bytes } = await readFile(instanceId, fileId);
  const range = getRange(request.headers.get("range"), bytes.length);
  if (range === "invalid") {
    return new Response(null, {
      status: 416,
      headers: { ...PRIVATE, "Content-Range": `bytes */${bytes.length}` },
    });
  }
  const isShown = !isDownload && SHOWN.test(mediaType);
  const body = range ? bytes.subarray(range.start, range.end + 1) : bytes;
  return new Response(new Uint8Array(body), {
    status: range ? 206 : 200,
    headers: {
      "Content-Type": mediaType,
      "Content-Length": String(body.length),
      "Content-Disposition": getDisposition(
        isShown ? "inline" : "attachment",
        name,
      ),
      "Accept-Ranges": "bytes",
      ...(range && {
        "Content-Range": `bytes ${range.start}-${range.end}/${bytes.length}`,
      }),
      // next.config.js adds a sandbox, and that the type isn't guessed.
      "Cross-Origin-Resource-Policy": "same-origin",
      // A file never changes. Vary keeps it from whoever signs in here next.
      "Cache-Control": "private, max-age=86400, immutable",
      Vary: "Cookie",
    },
  });
}

/**
 * A stored file, for its owner. Pictures, PDFs, sound and video are shown,
 * everything else is saved. `?download=1` saves any of them.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const instanceId = await requireInstanceId(request);
  if (instanceId instanceof Response) return instanceId;
  const { id } = await params;
  const isDownload = new URL(request.url).searchParams.get("download") === "1";

  const place = await getDownloadUrl(instanceId, id, { isDownload });
  if (!place) return refuse(404, "Not found");
  if (place !== "database") {
    return new Response(null, {
      status: 302,
      // The address stays the same for minutes, so the browser keeps the file.
      headers: { ...PRIVATE, Location: place.url },
    });
  }
  try {
    return await serve(request, instanceId, id, isDownload);
  } catch (error) {
    if (error instanceof FileError) return refuse(404, "Not found");
    throw error;
  }
}
