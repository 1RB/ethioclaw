import type { PageStep } from "./step-queue";

/** What turns the text that was typed so far into the text of the field now. */
export function getTypingSteps(before: string, now: string): PageStep[] {
  const [old, next] = [[...before], [...now]];
  let same = 0;
  while (same < old.length && old[same] === next[same]) same++;
  const text = next.slice(same).join("");
  return [
    ...old.slice(same).map((): PageStep => ({ type: "key", key: "Backspace" })),
    ...(text ? [{ type: "type" as const, text }] : []),
  ];
}
