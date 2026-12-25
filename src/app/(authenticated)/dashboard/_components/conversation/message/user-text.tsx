import { cn } from "~/lib/utils";
import { useComposerUi } from "../store/use-composer-ui";

/** Told by the text alone, since measuring it would move the thread. */
const LONG_CHARS = 700;
const LONG_LINES = 12;

interface UserTextProps {
  messageId: string;
  text: string;
}

/** Their words. A pasted email is cut short, so the thread stays easy to read. */
export function UserText({ messageId, text }: UserTextProps) {
  const isLong =
    text.length > LONG_CHARS || text.split("\n").length > LONG_LINES;

  return (
    <>
      <p
        className={cn(
          "[overflow-wrap:anywhere] break-words whitespace-pre-wrap",
          isLong && "line-clamp-8",
        )}
      >
        {text}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() =>
            useComposerUi.setState({
              sheet: { type: "full", target: { messageId, bubbleKey: "" } },
            })
          }
          className="press focus-visible:ring-ring text-detail relative mt-1 block rounded-full font-semibold underline-offset-2 outline-none after:absolute after:-inset-x-3 after:-inset-y-3 hover:underline focus-visible:ring-2"
        >
          Show all
        </button>
      )}
    </>
  );
}
