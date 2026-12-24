import { z } from "zod";

const outcome = z.object({
  successful: z.boolean().optional(),
  error: z.string().nullish(),
});
const envelope = outcome.extend({
  data: z
    .object({ results: z.array(z.object({ response: outcome.optional() })) })
    .optional()
    .catch(undefined),
});

function getFailure(value: z.infer<typeof outcome>): string | null {
  if (value.error) return value.error;
  return value.successful === false ? "The app reported a failure" : null;
}

export interface CallResults {
  /** The reason a whole call failed, or null. */
  failure: string | null;
  /** One per call of a batch, in order: why it failed, or null if it didn't. */
  calls: Array<string | null>;
}

/** Composio reports failures in the body, and one per call within a batch. */
export function getCallResults(output: Record<string, unknown>): CallResults {
  const parsed = envelope.safeParse(output);
  if (!parsed.success) return { failure: null, calls: [] };
  return {
    failure: getFailure(parsed.data),
    calls: (parsed.data.data?.results ?? []).map(({ response }) =>
      response ? getFailure(response) : null,
    ),
  };
}
