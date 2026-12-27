import { getExtension } from "../media-type";

export type FileKind =
  | "image"
  | "pdf"
  | "audio"
  | "video"
  | "word"
  | "excel"
  | "powerpoint"
  | "open-document"
  | "epub"
  | "zip"
  | "gzip"
  | "rtf"
  | "old-office"
  /** Text, or something nothing is known of. Its bytes tell. */
  | "other";

const VISIBLE = /^image\/(png|jpeg|gif|webp)$/;

const BY_TYPE: [RegExp, FileKind][] = [
  [VISIBLE, "image"],
  [/^application\/pdf$/, "pdf"],
  [/^audio\//, "audio"],
  [/^video\//, "video"],
  [/wordprocessingml|ms-word\.(document|template)/, "word"],
  [/spreadsheetml|ms-excel\.(sheet|template)/, "excel"],
  [
    /presentationml|ms-powerpoint\.(presentation|slideshow|template)/,
    "powerpoint",
  ],
  [/opendocument/, "open-document"],
  [/epub\+zip/, "epub"],
  [/^application\/(zip|x-zip-compressed|java-archive)$/, "zip"],
  [/^application\/(x-)?gzip$/, "gzip"],
  [/^(application|text)\/rtf$/, "rtf"],
  [/^application\/(msword|vnd\.ms-(excel|powerpoint))$/, "old-office"],
];

const BY_EXTENSION: Record<string, FileKind> = {
  docx: "word",
  docm: "word",
  dotx: "word",
  xlsx: "excel",
  xlsm: "excel",
  pptx: "powerpoint",
  pptm: "powerpoint",
  ppsx: "powerpoint",
  odt: "open-document",
  ods: "open-document",
  odp: "open-document",
  epub: "epub",
  zip: "zip",
  jar: "zip",
  gz: "gzip",
  rtf: "rtf",
  doc: "old-office",
  xls: "old-office",
  ppt: "old-office",
};

/** How a file is read. */
export function getKind(name: string, mediaType: string): FileKind {
  return (
    BY_TYPE.find(([pattern]) => pattern.test(mediaType))?.[1] ??
    BY_EXTENSION[getExtension(name)] ??
    "other"
  );
}
