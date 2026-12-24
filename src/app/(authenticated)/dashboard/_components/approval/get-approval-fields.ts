import { z } from "zod";

const multiExecuteInput = z.object({
  tools: z.array(
    z
      .object({
        tool_slug: z.string(),
        arguments: z.record(z.unknown()).optional(),
      })
      .passthrough(),
  ),
});

export interface ApprovalCall {
  slug: string;
  fields: Array<{ label: string; value: string }>;
}

function toFields(record: Record<string, unknown>): ApprovalCall["fields"] {
  const isLong = (value: string) => value.length > 80 || value.includes("\n");

  return Object.entries(record)
    .map(([key, value]) => ({
      label: key.replaceAll("_", " "),
      value:
        typeof value === "string" ? value : JSON.stringify(value, null, 2),
    }))
    .sort((a, b) => Number(isLong(a.value)) - Number(isLong(b.value)));
}

export function getApprovalFields(
  toolName: string,
  input: Record<string, unknown>,
): ApprovalCall[] {
  const parsed = multiExecuteInput.safeParse(input);
  if (!parsed.success) return [{ slug: toolName, fields: toFields(input) }];

  return parsed.data.tools.map(({ tool_slug, arguments: args, ...rest }) => ({
    slug: tool_slug,
    fields: toFields({ ...args, ...rest }),
  }));
}
