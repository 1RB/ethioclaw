export function joinText(before: string, after: string): string {
  const next = after.trim();
  if (!next) return before;
  return before && !/\s$/.test(before) ? `${before} ${next}` : before + next;
}
