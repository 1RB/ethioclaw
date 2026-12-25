import { z } from "zod";
import type { ApprovalEdit } from "~/server/api/routers/assistant/decideApproval.schema";

const list = z.array(z.unknown());
const record = z.record(z.unknown());

function setAt(parent: unknown, path: string[], value: string): unknown {
  const [step, ...rest] = path;
  if (step === undefined) return value;
  const items = list.safeParse(parent);
  if (items.success) {
    return items.data.map((item, index) =>
      String(index) === step ? setAt(item, rest, value) : item,
    );
  }
  const entries = record.safeParse(parent);
  if (!entries.success || !Object.hasOwn(entries.data, step)) return parent;
  return { ...entries.data, [step]: setAt(entries.data[step], rest, value) };
}

/**
 * The request as it will run with these edits, to show it. What really runs is
 * put together again by the server, from the same edits.
 */
export function editInput(
  input: Record<string, unknown>,
  edits: ApprovalEdit[],
): Record<string, unknown> {
  const isBatch = list.safeParse(input.tools).success;
  return edits.reduce(
    (result, { call, key, value }) =>
      record.parse(
        setAt(
          result,
          isBatch ? ["tools", String(call), "arguments", ...key] : key,
          value,
        ),
      ),
    input,
  );
}
