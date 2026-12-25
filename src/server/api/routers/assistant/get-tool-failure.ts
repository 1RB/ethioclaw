import { getCallResults } from "../trustclaw/agent/approvals/get-call-results";

const MAX_CHARS = 500;

/** Why a call failed, or null. For a batch, also how much of it went through. */
export function getToolFailure(output: Record<string, unknown>): string | null {
  const { failure, calls } = getCallResults(output);
  const failures = calls.filter((call) => call !== null);
  const first = failures[0] ?? failure;
  if (first === null) return null;

  const passed = calls.length - failures.length;
  const isPartial = failures.length > 0 && passed > 0;
  return (
    isPartial ? `${passed} of ${calls.length} went through. ${first}` : first
  ).slice(0, MAX_CHARS);
}
