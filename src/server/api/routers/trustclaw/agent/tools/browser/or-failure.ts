import { BrowserError } from "~/server/browser/browser-error";
import { FileError } from "~/server/files/file-error";

export interface BrowserFailure {
  successful: false;
  error: string;
}

/** Lets a tool answer with what went wrong, in words the model can pass on. */
export async function orFailure<T>(
  work: () => Promise<T>,
): Promise<T | BrowserFailure> {
  try {
    return await work();
  } catch (error) {
    const isTold = error instanceof BrowserError || error instanceof FileError;
    if (!isTold) console.error("[browser] a call failed:", error);
    return {
      successful: false,
      error: isTold ? error.message : "The browser didn't answer.",
    };
  }
}
