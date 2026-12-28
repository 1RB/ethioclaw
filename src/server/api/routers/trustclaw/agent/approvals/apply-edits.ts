import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { describedFill } from "~/server/browser/browser-call.schema";
import type { ApprovalEdit } from "../../../assistant/decideApproval.schema";
import { sanitizeString } from "../context/build-context";

export interface AppliedEdit {
  /** The path in words, such as "recipient email" */
  field: string;
  from: string;
  to: string;
}

export interface EditedInput {
  input: Record<string, unknown>;
  /** Only what really became different. */
  changes: AppliedEdit[];
}

const container = z.union([z.record(z.unknown()), z.array(z.unknown())]);
const batchInput = z.object({ tools: z.array(z.record(z.unknown())).min(1) });

/** These say what is called, or speak for the assistant. Edits never reach them. */
const LOCKED_KEYS = new Set(["tool_slug", "toolslug", "slug", "thought"]);

function refuse(): never {
  throw new TRPCError({
    code: "BAD_REQUEST",
    message: "That part of the request can't be changed",
  });
}

function getChild(parent: unknown, key: string): unknown {
  const parsed = container.safeParse(parent);
  if (!parsed.success || !Object.hasOwn(parsed.data, key)) return refuse();
  return Array.isArray(parsed.data)
    ? parsed.data[Number(key)]
    : parsed.data[key];
}

function replaceAt(parent: unknown, path: string[], value: string): unknown {
  const [key, ...rest] = path;
  if (key === undefined) return value;
  const child = replaceAt(getChild(parent, key), rest, value);
  if (Array.isArray(parent)) {
    return parent.map((item: unknown, index) =>
      String(index) === key ? child : item,
    );
  }
  return { ...z.record(z.unknown()).parse(parent), [key]: child };
}

/** Of the browser's calls. The rest says which page and element is meant. */
function isOpenInBrowser(
  toolName: string,
  input: Record<string, unknown>,
  key: string[],
): boolean {
  const field = describedFill.safeParse(input).data?.fields[Number(key[1])];
  // Typed privately. In here, it would be stored.
  if (field?.private) return false;
  return toolName === "browser_open"
    ? key.join(".") === "url"
    : toolName === "browser_type"
      ? key.join(".") === "text"
      : toolName === "browser_fill" &&
        /^fields\.\d+\.value$/.test(key.join("."));
}

/** Where an edit's path starts: inside the arguments of a batch's call. */
function getFullPath(
  toolName: string,
  input: Record<string, unknown>,
  { call, key }: ApprovalEdit,
): string[] {
  if (key.some((step) => LOCKED_KEYS.has(step.toLowerCase()))) return refuse();
  if (
    toolName.startsWith("browser_") &&
    !isOpenInBrowser(toolName, input, key)
  ) {
    return refuse();
  }
  if (batchInput.safeParse(input).success) {
    return ["tools", String(call), "arguments", ...key];
  }
  return call === 0 ? key : refuse();
}

/**
 * Puts the user's changes into a held call. Only texts that are there already
 * can change, so an edit can't add an argument or make it another call.
 */
export function applyEdits(
  toolName: string,
  input: Record<string, unknown>,
  edits: ApprovalEdit[],
): EditedInput {
  return edits.reduce<EditedInput>(
    (result, edit) => {
      const path = getFullPath(toolName, result.input, edit);
      const from = path.reduce<unknown>(getChild, result.input);
      if (typeof from !== "string") return refuse();

      const to = sanitizeString(edit.value);
      if (to === from) return result;
      return {
        input: z.record(z.unknown()).parse(replaceAt(result.input, path, to)),
        changes: [
          ...result.changes,
          { field: edit.key.join(" ").replaceAll("_", " "), from, to },
        ],
      };
    },
    { input, changes: [] },
  );
}
