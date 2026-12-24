import { memo } from "react";
import { finishMarkdown } from "./finish-markdown";
import { MarkdownBlock } from "./markdown-block";
import { splitBlocks } from "./split-blocks";

interface MarkdownTextProps {
  text: string;
  /** More is on its way, so the end of it may be half a word of markup. */
  isGrowing?: boolean;
}

export const MarkdownText = memo(function MarkdownText({
  text,
  isGrowing = false,
}: MarkdownTextProps) {
  const blocks = splitBlocks(isGrowing ? finishMarkdown(text) : text);

  return (
    <div className="text-bubble min-w-0 space-y-2 [overflow-wrap:anywhere] break-words">
      {blocks.map((block, i) => (
        <MarkdownBlock key={i} text={block} />
      ))}
    </div>
  );
});
