import { getExtension } from "~/server/files/media-type";
import { isPictureType } from "../files/shown-file";

/** Smaller is quicker to send, and nobody sees the difference in a message. */
const SHRINK_ABOVE = 600 * 1024;
const MAX_EDGE = 2048;
/** Above these the assistant can't look at a picture. */
const MAX_VISIBLE_BYTES = 7_400_000;
const MAX_VISIBLE_EDGE = 8000;

export interface PreparedFile {
  blob: Blob;
  name: string;
  mediaType: string;
  width: number | null;
  height: number | null;
  /** A picture's address on this page. */
  previewUrl: string | null;
}

/** What iPhones take photos in, which hardly anything else can open. */
function isHeic(file: File): boolean {
  return (
    /^image\/hei[cf]$/.test(file.type) ||
    ["heic", "heif"].includes(getExtension(file.name))
  );
}

async function draw(
  bitmap: ImageBitmap,
  width: number,
  height: number,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  // JPEG has no transparency, which would otherwise turn black.
  context.fillStyle = "white";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No picture"))),
      "image/jpeg",
      0.82,
    ),
  );
}

/**
 * Makes a file ready to be sent. Only pictures change: a photo gets smaller, and
 * any other picture only if it would be of no use otherwise.
 */
export async function prepareFile(
  file: File,
  { isPhoto, maxBytes }: { isPhoto: boolean; maxBytes: number },
): Promise<PreparedFile> {
  const asItIs: PreparedFile = {
    blob: file,
    name: file.name,
    mediaType: file.type,
    width: null,
    height: null,
    previewUrl: null,
  };
  if (!isPictureType(file.type) && !isHeic(file)) return asItIs;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // It can still be sent, as a file like any other
    return asItIs;
  }
  try {
    const { width, height } = bitmap;
    const edge = Math.max(width, height);
    const isTooLarge =
      file.size > Math.min(maxBytes, MAX_VISIBLE_BYTES) ||
      edge > MAX_VISIBLE_EDGE;
    const isHeavy = isPhoto && (file.size > SHRINK_ABOVE || edge > MAX_EDGE);
    // A GIF would stop moving
    const isKept =
      file.type === "image/gif" || (!isHeic(file) && !isTooLarge && !isHeavy);
    if (isKept) {
      return {
        ...asItIs,
        width,
        height,
        previewUrl: URL.createObjectURL(file),
      };
    }
    const scale = Math.min(1, MAX_EDGE / edge);
    const size = {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
    };
    const blob = await draw(bitmap, size.width, size.height);
    return {
      blob,
      name: `${file.name.replace(/\.[^.]*$/, "") || "Photo"}.jpg`,
      mediaType: blob.type,
      ...size,
      previewUrl: URL.createObjectURL(blob),
    };
  } catch {
    return asItIs;
  } finally {
    bitmap.close();
  }
}
