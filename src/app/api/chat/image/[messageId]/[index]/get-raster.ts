const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

/**
 * The bytes of a stored data URL. Null for anything but the four raster types,
 * since an SVG opened by itself would run its scripts as this site.
 */
export function getRaster(
  dataUrl: string,
): { type: string; bytes: Uint8Array<ArrayBuffer> } | null {
  const comma = dataUrl.indexOf(",");
  const type = TYPES.find(
    (known) => dataUrl.slice(0, comma) === `data:${known};base64`,
  );
  if (!type) return null;
  const bytes = Uint8Array.from(Buffer.from(dataUrl.slice(comma + 1), "base64"));
  return bytes.length > 0 ? { type, bytes } : null;
}
