import { gunzipSync } from "node:zlib";
import { FileError } from "../file-error";
import { formatSize } from "../format-size";
import { getMediaType } from "../media-type";
import { decodeText } from "./decode-text";
import { getKind } from "./get-kind";
import { PdfDocument } from "./pdf-document";
import { readDocx } from "./read-docx";
import { readEpub } from "./read-epub";
import { readOpenDocument } from "./read-open-document";
import { readPptx } from "./read-pptx";
import { readRtf } from "./read-rtf";
import { readXlsx } from "./read-xlsx";
import { TextBuilder } from "./text-builder";
import { ZipReader } from "./zip-reader";

const MAX_UNZIPPED_BYTES = 60 * 1024 * 1024;
const MAX_LISTED = 500;

/** What there is to read in a file. */
export type FileContent =
  | { type: "text"; text: string }
  /** To be looked at. */
  | { type: "image"; mediaType: string }
  | { type: "pdf"; pages: number }
  /** To be listened to. */
  | { type: "sound" }
  | { type: "unreadable"; reason: string };

export interface ContentSource {
  name: string;
  mediaType: string;
  bytes: Buffer;
}

function toText(text: string): FileContent {
  if (!text.trim())
    return { type: "unreadable", reason: "There is no text in it." };
  const builder = new TextBuilder();
  // Postgres can't store a zero.
  builder.add(text.replaceAll("\0", ""));
  return { type: "text", text: builder.toString() };
}

function listZip(zip: ZipReader): string {
  const files = zip.entries.filter(({ name }) => !name.endsWith("/"));
  const lines = files
    .slice(0, MAX_LISTED)
    .map(({ name, size }) => `${name} (${formatSize(size)})`);
  return [
    `An archive with ${files.length} files. Open one with \`entry\`:`,
    ...lines,
    ...(files.length > MAX_LISTED
      ? [`and ${files.length - MAX_LISTED} more`]
      : []),
  ].join("\n");
}

function unpackGzip(bytes: Buffer): Buffer {
  try {
    return gunzipSync(bytes, { maxOutputLength: MAX_UNZIPPED_BYTES });
  } catch {
    throw new FileError(
      "It is damaged, or unpacks to more than can be opened.",
    );
  }
}

function read({ name, mediaType, bytes }: ContentSource): FileContent {
  switch (getKind(name, mediaType)) {
    case "image":
      return { type: "image", mediaType };
    case "pdf":
      return { type: "pdf", pages: new PdfDocument(bytes).pageCount };
    case "audio":
    case "video":
      return { type: "sound" };
    case "word":
      return toText(readDocx(new ZipReader(bytes)));
    case "excel":
      return toText(readXlsx(new ZipReader(bytes)));
    case "powerpoint":
      return toText(readPptx(new ZipReader(bytes)));
    case "open-document":
      return toText(readOpenDocument(new ZipReader(bytes)));
    case "epub":
      return toText(readEpub(new ZipReader(bytes)));
    case "zip":
      return toText(listZip(new ZipReader(bytes)));
    case "rtf":
      return toText(readRtf(bytes.toString("latin1")));
    case "old-office":
      return {
        type: "unreadable",
        reason:
          "It is in the old Office format. Saved as docx, xlsx, pptx or PDF, it can be read.",
      };
    case "gzip": {
      const inner = name.replace(/\.gz$/i, "").replace(/\.tgz$/i, ".tar");
      // Each layer would be held in memory beside the others.
      if (/\.t?gz$/i.test(inner)) {
        return { type: "unreadable", reason: "It is packed more than once." };
      }
      const unpacked = unpackGzip(bytes);
      const content = read({
        name: inner,
        mediaType: getMediaType(inner, undefined, unpacked),
        bytes: unpacked,
      });
      return content.type === "text" || content.type === "unreadable"
        ? content
        : {
            type: "unreadable",
            reason: `It is packed as gzip. Unpacked, ${inner} can be opened.`,
          };
    }
    case "other": {
      const text = decodeText(bytes);
      return text === null
        ? {
            type: "unreadable",
            reason: `It is a file of the type ${mediaType}, which can't be read here. It can still be kept and sent on.`,
          }
        : toText(text);
    }
  }
}

/** Reads a file of any type. What can't be read says why. */
export function readContent(source: ContentSource): FileContent {
  try {
    return read(source);
  } catch (error) {
    if (!(error instanceof FileError)) {
      console.error("[files] reading a file failed:", source.mediaType, error);
    }
    return {
      type: "unreadable",
      reason:
        error instanceof FileError
          ? error.message
          : "It is damaged or of a kind that can't be opened.",
    };
  }
}

/** A file in a zip, for reading like any other. Throws a FileError without it. */
export function openEntry(archive: Buffer, entry: string): ContentSource {
  const zip = new ZipReader(archive);
  const bytes = zip.read(entry);
  if (!bytes) throw new FileError("There is no such file in the archive.");
  const name = entry.split("/").at(-1) ?? entry;
  return { name, mediaType: getMediaType(name, undefined, bytes), bytes };
}
