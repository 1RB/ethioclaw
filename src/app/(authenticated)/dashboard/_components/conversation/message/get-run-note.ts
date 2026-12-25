import type { ThreadItem } from "../contract";

export interface RunNote {
  text: string;
  /** What to offer, from `retry`. */
  action: "Try again" | "Keep going" | null;
}

function joinAll(texts: string[]): string {
  return texts.map((text) => text.replace(/\.$/, "")).join(". ");
}

/** Says from the record how a reply ended, if it isn't the whole answer. */
export function getRunNote(
  { runStatus, retry, record, parts, reactions }: ThreadItem,
  isBlank: boolean,
): RunNote | null {
  const action =
    retry === "rerun"
      ? "Try again"
      : retry === "continue"
        ? "Keep going"
        : null;

  if (runStatus === "complete") {
    const hasSaidSomething = parts.length > 0 || reactions.length > 0;
    return isBlank && !hasSaidSomething && retry
      ? { text: "Nothing came back.", action }
      : null;
  }
  if (runStatus !== "stopped" && runStatus !== "failed") return null;

  const start = runStatus === "stopped" ? "Stopped." : "That didn't work.";
  if (!record) return { text: start, action };
  const { done, uncertain } = record;
  const notes = [
    done.length > 0 &&
      `Already done: ${joinAll(done.map(({ text }) => text))}.`,
    uncertain.length > 0 && `${joinAll(uncertain.map(({ text }) => text))}.`,
    done.length + uncertain.length === 0 &&
      runStatus === "stopped" &&
      "Nothing was changed.",
  ].filter((note) => note !== false);
  return { text: [start, ...notes].join(" "), action };
}
