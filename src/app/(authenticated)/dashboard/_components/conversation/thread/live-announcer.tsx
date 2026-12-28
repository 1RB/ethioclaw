"use client";

import { describeFiles } from "../files/describe-files";
import { getTargetFiles } from "../files/get-target-files";
import { useConversation } from "../store/use-conversation";
import { isFresh } from "../store/thread-signals";

/** Reads a new reply to a screen reader once, when all of it is there. */
export function LiveAnnouncer({ assistantName }: { assistantName: string }) {
  const text = useConversation(({ messages, run }) => {
    const last = messages[messages.length - 1];
    // The first one may have been sent from the page before, unseen
    if (last?.delivery === "sent" && run) {
      const mine = messages.filter(({ role }) => role === "user");
      return mine.length === 1
        ? `Message sent. ${assistantName} is working.`
        : "";
    }
    if (last?.role !== "assistant" || last.runStatus === "running") return "";
    if (!isFresh(last.id)) return "";
    const files = describeFiles(getTargetFiles(last, { bubbleKey: "" }));
    return [
      ...last.parts.flatMap((part) =>
        part.type === "text" ? [part.text] : [],
      ),
      ...(files ? [`Sent: ${files}`] : []),
    ].join("\n");
  });

  return (
    <div role="status" className="sr-only">
      {text}
    </div>
  );
}
