import { z } from "zod";

/**
 * Of the browser's own calls. They say why, or name a place that the same call
 * also describes in words. An app can have an argument with any of these names, and
 * there it counts.
 */
const NOT_COMPARED = /^(thought|ref|submitRef|view|fields \d+ ref)$/;
/** What can't be shown in full can't be checked either. */
const MAX_CHARS = 2_000;
const SHOWN_AROUND = 20;
const MAX_VALUES = 12;
const MAX_VALUE_CHARS = 120;

const branch = z.union([z.record(z.unknown()), z.array(z.unknown())]);
const batch = z.object({ tools: z.array(z.unknown()) });

/** Every value of a call by its path, such as `tools 0 arguments subject`. */
function flatten(value: unknown, path = "", all = new Map<string, string>()) {
  const parsed = branch.safeParse(value);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    all.set(path, JSON.stringify(value) ?? "null");
    return all;
  }
  for (const [key, child] of Object.entries(parsed.data)) {
    flatten(child, `${path} ${key}`.trim(), all);
  }
  return all;
}

/** Only the part that differs, with a little of what is around it. */
function trimEqual(from: string, to: string): [string, string] {
  const limit = Math.min(from.length, to.length);
  let start = 0;
  while (start < limit && from[start] === to[start]) start++;
  let end = 0;
  while (end < limit - start && from.at(-1 - end) === to.at(-1 - end)) end++;
  const cut = (text: string) => {
    const first = Math.max(0, start - SHOWN_AROUND);
    const last = Math.min(text.length, text.length - end + SHOWN_AROUND);
    return text.slice(first, last);
  };
  return [cut(from), cut(to)];
}

interface ComparedCall {
  toolName: string;
  input: Record<string, unknown>;
}

function getValues({ toolName, input }: ComparedCall): Map<string, string> {
  // Around the calls of a batch are only notes for the tool router.
  const values = flatten(batch.safeParse(input).data ?? input);
  if (!toolName.startsWith("browser_")) return values;
  return new Map([...values].filter(([path]) => !NOT_COMPARED.test(path)));
}

/** The first values of a call, shortened, in the words that it really sends. */
export function describeValues(call: ComparedCall): string[] {
  return [...getValues(call)]
    .slice(0, MAX_VALUES)
    .map(([path, value]) => `${path}: ${value.slice(0, MAX_VALUE_CHARS)}`);
}

/**
 * What a corrected request does differently, one line for each value. Null if
 * that is too long to show whole.
 */
export function describeChanges(
  before: ComparedCall,
  now: ComparedCall,
): string[] | null {
  const from = getValues(before);
  const to = getValues(now);
  const lines = [...new Set([...from.keys(), ...to.keys()])].flatMap((path) => {
    const old = from.get(path);
    const next = to.get(path);
    if (old === next) return [];
    if (old === undefined) return [`${path} was added: ${next}`];
    if (next === undefined) return [`${path} was removed: ${old}`];
    const [was, is] = trimEqual(old, next);
    return [`${path} was ${was} and is now ${is}`];
  });
  return lines.join("").length > MAX_CHARS ? null : lines;
}
