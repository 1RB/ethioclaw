import { memo } from "react";
import { cn } from "~/lib/utils";
import { AssistantMessage } from "../message/assistant-message";
import { UserMessage } from "../message/user-message";
import { isFresh } from "../store/thread-signals";
import { HelloCat } from "./hello-cat";
import { NewLine } from "./new-line";
import { useRow } from "./thread-rows";
import { TimeLine } from "./time-line";

interface ThreadRowProps {
  id: string;
  isLast: boolean;
  startsNew: boolean;
  /** The greeting, for someone who hasn't written yet. */
  isHello: boolean;
}

/** One message with what stands above it. It renders again only if it changed itself. */
export const ThreadRow = memo(function ThreadRow({
  id,
  isLast,
  startsNew,
  isHello,
}: ThreadRowProps) {
  const row = useRow(id);
  if (!row) return null;
  const {
    message,
    blocks,
    startsDay,
    hasTime,
    joinsAbove,
    joinsBelow,
    source,
  } = row;
  const isNew = isFresh(message.id);
  const isMine = message.role === "user";

  return (
    <div data-row={message.id}>
      {startsNew && <NewLine />}
      {hasTime && <TimeLine date={message.createdAt} startsDay={startsDay} />}
      <div
        className={cn(
          !hasTime && (joinsAbove && !startsNew ? "pt-0.5" : "pt-3"),
        )}
      >
        <span className="sr-only">{isMine ? "You:" : "Assistant:"}</span>
        {source && (
          <p
            className={cn(
              "text-muted-foreground text-label px-1 pb-1",
              isMine && "text-right",
            )}
          >
            {source}
          </p>
        )}
        <div className="relative">
          <HelloCat isHere={isHello} />
          {isMine ? (
            <UserMessage
              message={message}
              isNew={isNew}
              isLast={isLast}
              joinsAbove={joinsAbove}
              joinsBelow={joinsBelow}
            />
          ) : (
            <AssistantMessage
              message={message}
              blocks={blocks}
              isNew={isNew}
              joinsAbove={joinsAbove}
              joinsBelow={joinsBelow}
            />
          )}
        </div>
      </div>
    </div>
  );
});
