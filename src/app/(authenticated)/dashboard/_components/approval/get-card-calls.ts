import { z } from "zod";
import { describeAction } from "~/server/api/routers/trustclaw/agent/approvals/describe-action";
import type { FieldLook } from "./field-look";
import { flattenArguments, humanizeKey, type Leaf } from "./flatten-arguments";
import { formatWhen } from "./format-when";
import { getBrowserCard } from "./get-browser-card";
import { MAIN_FIELDS } from "./main-fields";

export interface CardField {
  label: string;
  /** What to show. The texts themselves are in `leaves`. */
  value: string;
  leaves: Leaf[];
  isCode: boolean;
  look?: FieldLook;
}

export interface CardCall {
  /** Position in the batch, for edits. */
  index: number;
  action: string;
  fields: CardField[];
  /** Everything the fields above don't show word for word. */
  details: CardField[];
}

const batchInput = z.object({
  tools: z
    .array(
      z
        .object({
          tool_slug: z.string(),
          arguments: z.record(z.unknown()).catch({}),
        })
        .passthrough(),
    )
    .min(1),
});

const MAX_OTHER_FIELDS = 6;

/** The assistant's own words about the call, which the title shows already. */
const NOT_AN_ARGUMENT = new Set(["thought"]);

/** Names nobody types, such as `thread_id`. Changing one would hit another item. */
const ID_KEY = /(^|_)(id|ids|slug|token)$|Id$/;

function toField(label: string, leaves: Leaf[]): CardField {
  return {
    label,
    leaves,
    value: leaves.map(({ value }) => value).join(", "),
    isCode: leaves.some(({ key }) => key[0]?.startsWith("code") ?? false),
  };
}

function groupByKey(leaves: Leaf[]): CardField[] {
  const groups = new Map<string, Leaf[]>();
  for (const leaf of leaves) {
    // Items of a list belong together, however long it is
    const name = leaf.key.filter((step) => !/^\d+$/.test(step)).join(" ");
    groups.set(name, [...(groups.get(name) ?? []), leaf]);
  }
  return [...groups].map(([name, group]) => toField(humanizeKey(name), group));
}

/** Nothing to check, so it goes to the details. */
const isBlank = ({ leaves }: CardField) =>
  leaves.every(
    ({ value, isEditable }) =>
      value === "" || (!isEditable && value === "None"),
  );

const isLong = ({ value }: CardField) =>
  value.length > 80 || value.includes("\n");

const CONTENT_KEY =
  /^(body|text|message|content|description|markdown|markdown_text)$/i;

/** Written by someone for someone, unlike code, a list or an address. */
const isProse = ({ leaves, isCode, value }: CardField) =>
  leaves.length === 1 &&
  leaves[0]?.isEditable === true &&
  !isCode &&
  CONTENT_KEY.test(leaves[0].key.at(-1) ?? "") &&
  /\s/.test(value);

function readCall(
  index: number,
  slug: string,
  args: Record<string, unknown>,
): CardCall {
  const leaves = flattenArguments(args)
    .filter(({ key }) => !NOT_AN_ARGUMENT.has(key[0] ?? ""))
    .map((leaf) => ({
      ...leaf,
      isEditable:
        leaf.isEditable && !leaf.key.some((step) => ID_KEY.test(step)),
    }));
  const kind = /email|mail|draft/i.test(slug)
    ? "email"
    : /event|calendar/i.test(slug)
      ? "event"
      : null;
  const action = describeAction([slug]);

  if (kind) {
    const fields = MAIN_FIELDS[kind].flatMap(({ label, keys, look }) => {
      const own = keys.flatMap((name) =>
        leaves.filter(({ key }) => key[0] === name),
      );
      if (own.length === 0) return [];
      const field = { ...toField(label, own), look };
      if (isBlank(field)) return [];
      return [
        label === "When"
          ? { ...field, value: formatWhen(args) ?? field.value }
          : field,
      ];
    });
    if (fields.length > 0) {
      const shown = new Set(
        fields.filter(({ label }) => label !== "When").flatMap((f) => f.leaves),
      );
      const rest = leaves.filter((leaf) => !shown.has(leaf));
      return { index, action, fields, details: groupByKey(rest) };
    }
  }

  const readable = groupByKey(leaves).sort(
    (a, b) => Number(isLong(a)) - Number(isLong(b)),
  );
  const isMain = (field: CardField) =>
    !isBlank(field) && field.leaves.some(({ isEditable }) => isEditable);
  const main = readable.filter(isMain);
  // Never hide everything, and never hide the longest text, which is the content
  const fields =
    main.length === 0
      ? readable
      : main.length > MAX_OTHER_FIELDS
        ? [...main.slice(0, MAX_OTHER_FIELDS - 1), ...main.slice(-1)]
        : main;
  // The one text that it is all about says itself what it is. A name that says
  // more, such as "Internal note", always stays.
  const long = fields.filter(isLong);
  const last = fields.at(-1);
  const content =
    last && long.length === 1 && long[0] === last && isProse(last)
      ? last
      : null;
  return {
    index,
    action,
    fields: fields.map((field) =>
      field === content ? { ...field, look: "text" } : field,
    ),
    details: readable.filter((field) => !fields.includes(field)),
  };
}

/** The exact payload that will run, in the order someone would check it. */
export function getCardCalls(
  slugs: string[],
  toolName: string,
  input: Record<string, unknown>,
): CardCall[] {
  const forBrowser = getBrowserCard(toolName, input);
  if (forBrowser) return [forBrowser];
  const batch = batchInput.safeParse(input);
  if (!batch.success) return [readCall(0, slugs[0] ?? toolName, input)];

  const around = Object.fromEntries(
    Object.entries(input).filter(([name]) => name !== "tools"),
  );
  const calls = batch.data.tools.map(
    ({ tool_slug, arguments: args, ...rest }, index) => {
      const call = readCall(index, tool_slug, args);
      return { ...call, details: [...call.details, ...readAround(rest)] };
    },
  );
  const last = calls.at(-1);
  if (last) last.details = [...last.details, ...readAround(around)];
  return calls;
}

/** What is sent along with the arguments. It is shown, but can't be changed. */
function readAround(record: Record<string, unknown>): CardField[] {
  return groupByKey(
    flattenArguments(record)
      .filter(({ key }) => !NOT_AN_ARGUMENT.has(key[0] ?? ""))
      .map((leaf) => ({ ...leaf, isEditable: false })),
  );
}
