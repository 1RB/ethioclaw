import type { IncomingMessage } from "node:http";
import { request } from "node:https";
import { FileError } from "./file-error";
import { formatSize } from "./format-size";
import { resolvePublic } from "./resolve-public";

const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 60_000;

export interface FetchedFile {
  name: string;
  mediaType: string;
  bytes: Buffer;
}

function getUrl(address: string, base?: URL): URL {
  if (!URL.canParse(address, base)) {
    throw new FileError("That isn't a web address.");
  }
  const url = new URL(address, base);
  const isPlain =
    url.protocol === "https:" && !url.port && !url.username && !url.password;
  if (!isPlain) {
    throw new FileError("Only plain https addresses can be fetched.");
  }
  return url;
}

/** Asks exactly the server whose address was checked, whatever DNS says next. */
async function ask(url: URL, signal: AbortSignal): Promise<IncomingMessage> {
  const { address, family } = await resolvePublic(url.hostname);
  return new Promise((resolve, reject) => {
    const asking = request(
      url,
      {
        signal,
        agent: false,
        headers: {
          accept: "*/*",
          "accept-encoding": "identity",
          "user-agent": "Mozilla/5.0 (compatible; EthioClaw)",
        },
        lookup: (_host, options, done) => {
          if (options.all) done(null, [{ address, family }]);
          else done(null, address, family);
        },
      },
      resolve,
    );
    asking.on("error", reject);
    asking.end();
  });
}

async function readAll(
  response: IncomingMessage,
  maxBytes: number,
): Promise<Buffer> {
  const tooLarge = () =>
    new FileError(`That file is larger than ${formatSize(maxBytes)}.`);
  if (Number(response.headers["content-length"] ?? 0) > maxBytes) {
    throw tooLarge();
  }
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of response) {
    if (!Buffer.isBuffer(chunk)) continue;
    length += chunk.length;
    if (length > maxBytes) throw tooLarge();
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, length);
}

function decode(name: string): string {
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

function getName(url: URL, disposition: string): string {
  const encoded = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(disposition)?.[1];
  const plain = /filename\s*=\s*(?:"([^"]*)"|([^;]+))/i.exec(disposition);
  return (
    (encoded && decode(encoded.trim())) ??
    plain?.[1] ??
    plain?.[2]?.trim() ??
    decode(url.pathname.split("/").at(-1) ?? "")
  );
}

/**
 * Fetches a file from the open internet. It reaches no address inside a network,
 * not by name, by a redirect or by a DNS answer that changes. Throws a FileError
 * that says why it couldn't.
 */
export async function fetchPublic(
  address: string,
  maxBytes: number,
): Promise<FetchedFile> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = getUrl(address);
  try {
    for (let step = 0; step <= MAX_REDIRECTS; step++) {
      const response = await ask(url, signal);
      const { statusCode = 0, headers } = response;
      if (statusCode >= 300 && statusCode < 400 && headers.location) {
        response.destroy();
        url = getUrl(headers.location, url);
        continue;
      }
      if (statusCode !== 200) {
        response.destroy();
        throw new FileError(`The site answered with an error: ${statusCode}.`);
      }
      try {
        return {
          name: getName(url, headers["content-disposition"] ?? ""),
          mediaType: headers["content-type"] ?? "",
          bytes: await readAll(response, maxBytes),
        };
      } finally {
        response.destroy();
      }
    }
  } catch (error) {
    if (error instanceof FileError) throw error;
    throw new FileError("The file couldn't be fetched from that site.");
  }
  throw new FileError("That address leads in circles.");
}
