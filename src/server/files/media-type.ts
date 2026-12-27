const BY_EXTENSION: Record<string, string> = {
  avi: "video/x-msvideo",
  bmp: "image/bmp",
  css: "text/css",
  csv: "text/csv",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  epub: "application/epub+zip",
  gif: "image/gif",
  gz: "application/gzip",
  heic: "image/heic",
  heif: "image/heif",
  htm: "text/html",
  html: "text/html",
  ics: "text/calendar",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  js: "text/javascript",
  json: "application/json",
  m4a: "audio/mp4",
  md: "text/markdown",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
  odp: "application/vnd.oasis.opendocument.presentation",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  odt: "application/vnd.oasis.opendocument.text",
  oga: "audio/ogg",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  pdf: "application/pdf",
  png: "image/png",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  rtf: "application/rtf",
  svg: "image/svg+xml",
  tsv: "text/tab-separated-values",
  txt: "text/plain",
  vcf: "text/vcard",
  wav: "audio/wav",
  webm: "video/webm",
  webp: "image/webp",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xml: "application/xml",
  yaml: "application/yaml",
  yml: "application/yaml",
  zip: "application/zip",
};

const UNKNOWN = "application/octet-stream";
const VALID =
  /^[a-z0-9][a-z0-9!#$&^_.+-]{0,63}\/[a-z0-9][a-z0-9!#$&^_.+-]{0,126}$/;

export function getExtension(name: string): string {
  return /\.([a-z0-9]{1,10})$/i.exec(name)?.[1]?.toLowerCase() ?? "";
}

/** The ending that goes with a type, or "" if there is no usual one. */
export function getExtensionFor(mediaType: string): string {
  if (mediaType === "image/jpeg") return "jpg";
  if (mediaType === "audio/ogg") return "ogg";
  if (mediaType === "text/html") return "html";
  return (
    Object.entries(BY_EXTENSION).find(([, type]) => type === mediaType)?.[0] ??
    ""
  );
}

function sniff(bytes: Buffer): string | null {
  const start = bytes.toString("latin1", 0, 16);
  if (start.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (start.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (/^GIF8[79]a/.test(start)) return "image/gif";
  if (/^RIFF[^]{4}WEBP/.test(start)) return "image/webp";
  if (/^RIFF[^]{4}WAVE/.test(start)) return "audio/wav";
  if (start.startsWith("%PDF-")) return "application/pdf";
  return null;
}

const SNIFFED = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "application/pdf",
]);

/**
 * What a file is. Its first bytes count more than what was claimed, since the
 * types they tell are the ones that a browser or the model opens.
 */
export function getMediaType(
  name: string,
  claimed: string | undefined,
  start?: Buffer,
): string {
  const found = start && sniff(start);
  if (found) return found;
  const byName = BY_EXTENSION[getExtension(name)];
  const type = claimed?.split(";")[0]?.trim().toLowerCase() ?? "";
  const isVague =
    !VALID.test(type) || type === UNKNOWN || type === "text/plain";
  const best = isVague
    ? (byName ?? (type === "text/plain" ? type : UNKNOWN))
    : type;
  // It says that it is one of those, but it isn't.
  return start && SNIFFED.has(best) ? UNKNOWN : best;
}
