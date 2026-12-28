import type { StoredToolPart } from "../stored-content.schema";

const MAX_CHARS = 1_000;
const LEFT_OUT = "[Left out here. read_file shows the file.]";

/** What the model passed to a call, without a whole file it wrote into one. */
export function toHistoryInput({
  toolName,
  input,
  output,
}: StoredToolPart): Record<string, unknown> {
  if (toolName !== "create_file" || output.sent !== true) return input;
  const { text, sheets, ...rest } = input;
  if (JSON.stringify([text, sheets]).length <= MAX_CHARS) return input;
  return { ...rest, ...(text ? { text: LEFT_OUT } : { sheets: LEFT_OUT }) };
}
