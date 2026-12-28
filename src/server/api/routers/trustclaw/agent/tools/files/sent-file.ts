import type { FileInfo } from "~/server/files/file-info";
import { FileError } from "~/server/files/file-error";

/** The thread shows this as a picture or a file card, and Telegram gets the file. */
export type SentFile = { sent: true; note: string } & FileInfo;

export type NotSent = { sent: false; error: string };

const SHOWN = "They see it in the conversation now, so don't add a link to it.";

export function toSentFile(file: FileInfo): SentFile {
  return { sent: true, ...file, note: SHOWN };
}

/** Lets a tool answer with what went wrong, in words the model can pass on. */
export async function orNotSent<Result>(
  work: () => Promise<Result>,
): Promise<Result | NotSent> {
  try {
    return await work();
  } catch (error) {
    if (!(error instanceof FileError)) {
      console.error("[files] a tool failed:", error);
    }
    return {
      sent: false,
      error:
        error instanceof FileError
          ? error.message
          : "That didn't work right now.",
    };
  }
}
