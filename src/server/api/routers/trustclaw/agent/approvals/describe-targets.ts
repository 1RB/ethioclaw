import { describeTarget } from "./describe-target";

/** Who or what a request goes to, all of its calls together. */
export function describeTargets(
  calls: Record<string, unknown>[],
): string | null {
  const targets = [
    ...new Set(calls.flatMap((call) => describeTarget(call) ?? [])),
  ];
  return targets.length > 2
    ? `${targets[0]} and ${targets.length - 1} others`
    : targets.join(" and ") || null;
}
