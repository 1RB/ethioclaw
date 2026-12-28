export interface ImageSize {
  width: number;
  height: number;
}

function getJpegSize(bytes: Buffer): ImageSize | null {
  let offset = 2;
  let isTurned = false;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1]!;
    if (marker === 0xff) {
      offset++;
      continue;
    }
    // SOF0 to SOF15, without the three that are something else
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker)
    ) {
      const height = bytes.readUInt16BE(offset + 5);
      const width = bytes.readUInt16BE(offset + 7);
      return isTurned ? { width: height, height: width } : { width, height };
    }
    const length = bytes.readUInt16BE(offset + 2);
    if (marker === 0xe1) {
      isTurned ||= isTurnedByExif(
        bytes.subarray(offset + 4, offset + 2 + length),
      );
    }
    offset += 2 + length;
  }
  return null;
}

/** Phones store a portrait photo lying down, with a note to turn it. */
function isTurnedByExif(segment: Buffer): boolean {
  if (segment.toString("latin1", 0, 6) !== "Exif\0\0") return false;
  const tiff = segment.subarray(6);
  if (tiff.length < 8) return false;
  const isLittle = tiff.toString("latin1", 0, 2) === "II";
  const read16 = (at: number) =>
    isLittle ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at);
  const start = isLittle ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  if (start + 2 > tiff.length) return false;
  const count = read16(start);
  for (let index = 0; index < count; index++) {
    const entry = start + 2 + index * 12;
    if (entry + 12 > tiff.length) return false;
    if (read16(entry) === 0x0112) return read16(entry + 8) >= 5;
  }
  return false;
}

function getWebpSize(bytes: Buffer): ImageSize | null {
  switch (bytes.toString("latin1", 12, 16)) {
    case "VP8X":
      return {
        width: bytes.readUIntLE(24, 3) + 1,
        height: bytes.readUIntLE(27, 3) + 1,
      };
    case "VP8L": {
      const bits = bytes.readUInt32LE(21);
      return {
        width: (bits & 0x3fff) + 1,
        height: ((bits >> 14) & 0x3fff) + 1,
      };
    }
    case "VP8 ":
      return {
        width: bytes.readUInt16LE(26) & 0x3fff,
        height: bytes.readUInt16LE(28) & 0x3fff,
      };
    default:
      return null;
  }
}

/** The size of a picture as it is shown, from how its file begins. */
export function getImageSize(
  bytes: Buffer,
  mediaType: string,
): ImageSize | null {
  try {
    const size =
      mediaType === "image/png"
        ? { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
        : mediaType === "image/gif"
          ? { width: bytes.readUInt16LE(6), height: bytes.readUInt16LE(8) }
          : mediaType === "image/jpeg"
            ? getJpegSize(bytes)
            : mediaType === "image/webp"
              ? getWebpSize(bytes)
              : null;
    return size && size.width > 0 && size.height > 0 ? size : null;
  } catch {
    // It ends too early.
    return null;
  }
}
