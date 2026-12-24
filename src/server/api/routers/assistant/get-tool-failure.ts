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

function failure(value: z.infer<typeof outcome>): string | null {
  if (value.error) return value.error;
  return value.successful === false ? "The app reported a failure" : null;
}

/** Composio reports failures in the body, including per tool in a batch. */
export function getToolFailure(output: Record<string, unknown>): string | null {
  const parsed = envelope.safeParse(output);
  if (!parsed.success) return null;

  const failures = [
    failure(parsed.data),
    ...(parsed.data.data?.results ?? []).map((r) =>
      r.response ? failure(r.response) : null,
    ),
  ];
  return failures.find((f) => f !== null)?.slice(0, 500) ?? null;
}
