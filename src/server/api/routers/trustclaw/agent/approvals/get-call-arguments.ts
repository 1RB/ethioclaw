import { z } from "zod";

const batchInput = z.object({
  tools: z.array(z.object({ arguments: z.record(z.unknown()).catch({}) })).min(1),
});

/** What each app call of a request is given. One entry unless it is a batch. */
export function getCallArguments(
  input: Record<string, unknown>,
): Array<Record<string, unknown>> {
  const batch = batchInput.safeParse(input);
  return batch.success
    ? batch.data.tools.map((call) => call.arguments)
    : [input];
}
