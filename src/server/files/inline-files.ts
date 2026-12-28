import {
  hasReference,
  parseReferenceUrl,
  type FileReference,
} from "./file-reference";
import { FileError } from "./file-error";
import { getImageSize } from "./image-size";
import {
  claudeRequest,
  referencedBlock,
  resultBlock,
  type ClaudeBlock,
} from "./inline-files.schema";
import { readFile } from "./read-file";
import { openEntry } from "./reading/read-content";
import { PdfDocument } from "./reading/pdf-document";
import { getImageProblem } from "./visible-image";

/** Well below what Claude takes, since a long wait helps nobody. */
const MAX_TOTAL_CHARS = 30_000_000;
/** With more of them in a request, each may have 3000 pixels at a side only. */
const MANY_IMAGES = 20;
const MAX_EDGE_OF_MANY = 3_000;
const MAX_CACHED_BYTES = 64 * 1024 * 1024;

interface Loaded {
  mediaType: string;
  data: string;
  edge: number;
}

// Each step of a run sends the same files again. Shared by all routes.
const globalForFiles = globalThis as typeof globalThis & {
  loadedFiles: Map<string, Loaded> | undefined;
};
const cache = (globalForFiles.loadedFiles ??= new Map<string, Loaded>());

function keep(url: string, loaded: Loaded): void {
  cache.delete(url);
  cache.set(url, loaded);
  let size = 0;
  for (const { data } of cache.values()) size += data.length;
  for (const [oldest, { data }] of cache) {
    if (size <= MAX_CACHED_BYTES) return;
    cache.delete(oldest);
    size -= data.length;
  }
}

async function load({
  instanceId,
  fileId,
  entry,
  pages,
}: FileReference): Promise<Loaded> {
  const stored = await readFile(instanceId, fileId);
  const { mediaType, bytes } = entry ? openEntry(stored.bytes, entry) : stored;
  if (mediaType === "application/pdf") {
    const pdf = new PdfDocument(bytes);
    const isWhole =
      !pages || (pages.first === 1 && pages.last >= pdf.pageCount);
    const shown = isWhole ? bytes : pdf.takePages(pages.first, pages.last);
    return { mediaType, data: shown.toString("base64"), edge: 0 };
  }
  const size = getImageSize(bytes, mediaType);
  const problem = getImageProblem({ mediaType, size: bytes.length, ...size });
  if (problem) throw new FileError(problem);
  return {
    mediaType,
    data: bytes.toString("base64"),
    edge: Math.max(size?.width ?? 0, size?.height ?? 0),
  };
}

/** Everything in a request that is shown to Claude, also what tools returned. */
function flatten(blocks: ClaudeBlock[]): ClaudeBlock[] {
  return blocks.flatMap((block) => {
    const result = resultBlock.safeParse(block);
    return result.success ? [block, ...result.data.content] : [block];
  });
}

/**
 * Puts the bytes of stored files into a request to Claude, the newest first. What
 * can't be read or no longer fits becomes a note, so that a reply never fails for
 * a file.
 */
export async function inlineFiles(body: string): Promise<string> {
  if (!hasReference(body)) return body;
  const request = claudeRequest.parse(JSON.parse(body));
  const all = flatten(
    request.messages.flatMap(({ content }) =>
      typeof content === "string" ? [] : content,
    ),
  );
  const hasMany =
    all.filter(({ type }) => type === "image").length > MANY_IMAGES;
  const urls = all.flatMap((block) => {
    const parsed = referencedBlock.safeParse(block);
    return parsed.success && parseReferenceUrl(parsed.data.source.url)
      ? [parsed.data.source.url]
      : [];
  });

  const found = new Map<string, Loaded | string>();
  let left = MAX_TOTAL_CHARS;
  for (const url of [...new Set(urls.reverse())]) {
    try {
      const loaded = cache.get(url) ?? (await load(parseReferenceUrl(url)!));
      keep(url, loaded);
      if (loaded.data.length > left) {
        found.set(
          url,
          "[A file that is too large to be shown beside the others]",
        );
      } else if (hasMany && loaded.edge > MAX_EDGE_OF_MANY) {
        found.set(url, "[A large picture that can't be shown beside so many]");
      } else {
        left -= loaded.data.length;
        found.set(url, loaded);
      }
    } catch (error) {
      if (!(error instanceof FileError)) {
        console.error("[files] adding a file to a request failed:", error);
      }
      const reason =
        error instanceof FileError ? error.message : "It can't be read now.";
      found.set(url, `[A file that can't be shown. ${reason}]`);
    }
  }

  const fill = (block: ClaudeBlock): ClaudeBlock => {
    const result = resultBlock.safeParse(block);
    if (result.success) {
      return { ...result.data, content: result.data.content.map(fill) };
    }
    const parsed = referencedBlock.safeParse(block);
    const file = parsed.success && found.get(parsed.data.source.url);
    if (!parsed.success || !file) return block;
    const { source: _source, title: _title, ...rest } = parsed.data;
    if (typeof file === "string") {
      return {
        type: "text",
        text: file,
        ...(rest.cache_control !== undefined && {
          cache_control: rest.cache_control,
        }),
      };
    }
    return {
      ...parsed.data,
      source: { type: "base64", media_type: file.mediaType, data: file.data },
    };
  };
  return JSON.stringify({
    ...request,
    messages: request.messages.map((message) => ({
      ...message,
      content:
        typeof message.content === "string"
          ? message.content
          : message.content.map(fill),
    })),
  });
}
