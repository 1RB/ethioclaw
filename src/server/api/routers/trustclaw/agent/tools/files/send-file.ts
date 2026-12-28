import { zodSchema } from "ai";
import type { Tool } from "ai";
import { db } from "~/server/clients/db";
import { fetchPublic } from "~/server/files/fetch-public";
import { FileError } from "~/server/files/file-error";
import {
  fileInfoSelect,
  toFileInfo,
  type FileInfo,
} from "~/server/files/file-info";
import { DATABASE_LIMITS, STORAGE_LIMITS } from "~/server/files/file-limits";
import { getExtension, getMediaType } from "~/server/files/media-type";
import { saveFile } from "~/server/files/save-file";
import { hasBucket } from "~/server/files/storage/has-bucket";
import { env } from "~/env";
import { sendFileInput, type SendFileInput } from "./send-file.schema";
import {
  orNotSent,
  toSentFile,
  type NotSent,
  type SentFile,
} from "./sent-file";

const NOT_FREE =
  "This address is neither from the user nor from what an app or a page gave you, so it isn't opened. Search for the file, or ask them for the link.";

interface SendFileParams {
  instanceId: string;
  /** Whether fetching an address can't carry private data out. */
  canFetch: (url: string) => Promise<boolean>;
}

async function findFile(instanceId: string, fileId: string): Promise<FileInfo> {
  const file = await db.storedFile.findFirst({
    where: { id: fileId, instanceId, status: "ready" },
    select: fileInfoSelect,
  });
  if (!file) throw new FileError("There is no such file, or it was deleted.");
  return toFileInfo(file);
}

async function fetchFile(
  instanceId: string,
  url: string,
  wantedName: string | undefined,
): Promise<FileInfo> {
  // The worker can't tell whether there is a bucket. Saving it checks again.
  const { maxBytes } =
    env.IS_WORKER === "true" || hasBucket() ? STORAGE_LIMITS : DATABASE_LIMITS;
  const { name, mediaType: claimed, bytes } = await fetchPublic(url, maxBytes);
  const mediaType = getMediaType(name, claimed, bytes);
  const isPage =
    /^(text\/html|application\/xhtml)/.test(mediaType) &&
    !/^html?$/.test(getExtension(name));
  if (isPage) {
    throw new FileError(
      "That is a web page, not a file. Find the address of the file itself.",
    );
  }
  return saveFile(instanceId, {
    name: wantedName ?? name,
    mediaType: claimed,
    bytes,
    origin: "assistant",
  });
}

/** Shows a file that exists already, stored here or on the internet. */
export function createSendFileTool({
  instanceId,
  canFetch,
}: SendFileParams): Tool<
  SendFileInput,
  SentFile | NotSent | ({ sent: false; saved: true } & FileInfo)
> {
  return {
    description:
      "Give the user a file or picture in the conversation: a stored one, or one from a web address, such as a search result or a file an app returned",
    inputSchema: zodSchema(sendFileInput),
    execute: ({ fileId, url, name, onlySave }) =>
      orNotSent(async () => {
        if (fileId) return toSentFile(await findFile(instanceId, fileId));
        if (!url) throw new FileError("Give a `fileId` or a `url`.");
        if (!(await canFetch(url))) throw new FileError(NOT_FREE);
        const file = await fetchFile(instanceId, url, name);
        return onlySave
          ? { sent: false as const, saved: true as const, ...file }
          : toSentFile(file);
      }),
  };
}
