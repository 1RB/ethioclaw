import { isTrpcError } from "~/clients/trpc/errors";

/** Why the server won't take a file, which trying again wouldn't change. */
export function getUploadRefusal(error: unknown): string | null {
  if (!isTrpcError(error)) return null;
  const { code } = (error.data ?? {}) as { code?: string };
  return code === "BAD_REQUEST" ? error.message : null;
}
