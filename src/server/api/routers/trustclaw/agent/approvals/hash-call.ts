import { createHash } from "crypto";

/** Names one exact call. An approval runs only what this was made from. */
export function hashCall(
  toolName: string,
  input: Record<string, unknown>,
): string {
  return createHash("sha256")
    .update(`${toolName}:${JSON.stringify(input)}`)
    .digest("hex");
}
