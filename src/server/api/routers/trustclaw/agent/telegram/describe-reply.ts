import { env } from "~/env";
import type { ReplyRecord } from "../../../conversation/thread-message";
import type { RunStatus } from "../run-status";
import type { StoredPart } from "../stored-content.schema";

interface ReplyToDescribe {
  id: string;
  status: RunStatus;
  parts: StoredPart[];
  record: ReplyRecord | null;
  /** Titles of what waits on a card. */
  waiting: string[];
  /** Files or pictures are sent along with it. */
  hasFiles: boolean;
  /** The assistant's reaction, if it answered with one. */
  reaction: string | null;
  /** It is on their message in Telegram, so it isn't said again. */
  isReactionShown: boolean;
}

function describeRecord(record: ReplyRecord | null): string[] {
  if (!record) return [];
  return [
    ...(record.done.length > 0
      ? [`Already done: ${record.done.map(({ text }) => text).join("; ")}.`]
      : []),
    ...record.failed.map(({ text }) => text),
    ...record.uncertain.map(({ text }) => text),
  ];
}

/** A finished reply as text, for a chat that can't show cards. "" for nothing. */
export function describeReply({
  id,
  status,
  parts,
  record,
  waiting,
  hasFiles,
  reaction,
  isReactionShown,
}: ReplyToDescribe): string {
  const texts = parts.flatMap((part) =>
    // Says that something waits, which the link below does better.
    part.type === "text" && !part.whilePending ? [part.text] : [],
  );
  const link = `${env.NEXT_PUBLIC_APP_URL}/dashboard?m=${encodeURIComponent(id)}`;
  const isBroken = status === "stopped" || status === "failed";
  const isEmpty = texts.length === 0 && waiting.length === 0 && !hasFiles;

  return [
    ...texts,
    ...(status === "failed" ? ["That didn't work."] : []),
    ...(status === "stopped" ? ["I stopped before this was finished."] : []),
    ...(isBroken
      ? [...describeRecord(record), `Go on in the app: ${link}`]
      : []),
    ...(status === "complete" && isEmpty && !isReactionShown
      ? [reaction === "✅" ? "Done." : (reaction ?? "I have nothing to add.")]
      : []),
    ...(waiting.length > 0
      ? [
          [
            ...waiting.map((title) => `Waiting for you: ${title}`),
            `Say yes here, or review it at ${link}`,
          ].join("\n"),
        ]
      : []),
  ].join("\n\n");
}
