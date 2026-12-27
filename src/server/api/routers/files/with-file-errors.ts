import { TRPCError } from "@trpc/server";
import { FileError } from "~/server/files/file-error";

/** Passes on what the user can do something about, in its own words. */
export async function withFileErrors<Result>(
  work: () => Promise<Result>,
): Promise<Result> {
  try {
    return await work();
  } catch (error) {
    if (!(error instanceof FileError)) throw error;
    throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
  }
}
