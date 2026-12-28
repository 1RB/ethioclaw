/** What Claude takes: 10 MB of base64 and 8000 pixels at each side. */
const MAX_IMAGE_BYTES = 7_400_000;
const MAX_EDGE = 8_000;

const TYPES = /^image\/(png|jpeg|gif|webp)$/;

/** Why a picture can't be looked at, or null if it can. */
export function getImageProblem({
  mediaType,
  size,
  width = 0,
  height = 0,
}: {
  mediaType: string;
  size: number;
  width?: number;
  height?: number;
}): string | null {
  if (!TYPES.test(mediaType)) {
    return "It is a picture of a kind that can't be looked at. As JPEG or PNG it can.";
  }
  if (size > MAX_IMAGE_BYTES || Math.max(width, height) > MAX_EDGE) {
    return "It is too large to look at. A smaller copy works.";
  }
  return null;
}
