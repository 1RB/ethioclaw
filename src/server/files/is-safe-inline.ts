/** Can't run anything, so a browser may show it by itself. An SVG can. */
export function isSafeInline(mediaType: string): boolean {
  return (
    /^image\/(png|jpeg|gif|webp|avif|bmp)$/.test(mediaType) ||
    /^(audio|video)\/[\w.+-]+$/.test(mediaType) ||
    mediaType === "application/pdf"
  );
}
